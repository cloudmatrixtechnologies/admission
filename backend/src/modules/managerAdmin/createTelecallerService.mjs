
import bcrypt from "bcryptjs";
import { randomBytes } from "node:crypto";

import User from "../users/userModel.mjs";
import { normalizeMobile } from "../../utils/normalizeMobile.mjs";

function generateTemporaryPassword() {
  const characters =
    "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%";

  let password = "";

  while (
    password.length < 12 ||
    !/[A-Z]/.test(password) ||
    !/[a-z]/.test(password) ||
    !/[0-9]/.test(password) ||
    !/[^A-Za-z0-9]/.test(password)
  ) {
    const randomValues = randomBytes(16);

    password = Array.from(randomValues, (value) =>
      characters[value % characters.length]
    )
      .slice(0, 16)
      .join("");
  }

  return password;
}

export async function createTelecallerAccount(telecallerData) {
  const {
    fullName,
    mobileNumber,
    mobileCountry,
    passwordMode,
    password,
  } = telecallerData;

  const normalizedMobile = normalizeMobile(
    mobileNumber,
    mobileCountry
  );

  const existingUser = await User.findOne({
    mobileNumber: normalizedMobile,
  }).select("_id");

  if (existingUser) {
    const error = new Error(
      "An account already exists with this mobile number."
    );

    error.statusCode = 409;
    throw error;
  }

  const finalPassword =
    passwordMode === "auto"
      ? generateTemporaryPassword()
      : password;

  if (Buffer.byteLength(finalPassword, "utf8") > 72) {
    const error = new Error(
      "Password must not exceed 72 UTF-8 bytes."
    );

    error.statusCode = 400;
    throw error;
  }

  const passwordHash = await bcrypt.hash(finalPassword, 12);

 const telecaller = await User.create({
  fullName,
  mobileNumber: normalizedMobile,
  role: "telecaller",
  passwordHash,
  status: "active",
  mobileVerifiedAt: new Date(),
  mustChangePassword: passwordMode === "auto",
});
  return {
    id: telecaller._id.toString(),
    fullName: telecaller.fullName,
    mobileNumber: telecaller.mobileNumber,
    role: telecaller.role,
    status: telecaller.status,
    temporaryPassword:
      passwordMode === "auto" ? finalPassword : null,
  };
}

