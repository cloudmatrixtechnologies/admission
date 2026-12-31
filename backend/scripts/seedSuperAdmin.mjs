import "dotenv/config";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";

// Update these two paths to match your backend structure
import User from "../src/modules/users/userModel.mjs";
import { normalizeMobile } from "../src/utils/normalizeMobile.mjs";

const MONGO_URI = process.env.MONGO_URI || process.env.MONGODB_URI;
const fullName = (process.env.SEED_SUPERADMIN_NAME || "Super Admin").trim();
const rawMobile = process.env.SEED_SUPERADMIN_MOBILE?.trim();
const mobileCountry = (process.env.SEED_SUPERADMIN_COUNTRY || "IN")
  .trim()
  .toUpperCase();
const password = process.env.SEED_SUPERADMIN_PASSWORD;
const mustChangePassword =
  process.env.SEED_SUPERADMIN_FORCE_CHANGE !== "false";

function validatePassword(pw) {
  if (!pw || typeof pw !== "string") {
    throw new Error("SEED_SUPERADMIN_PASSWORD is required.");
  }
  if (pw.length < 8 || pw.length > 72) {
    throw new Error("Password must be between 8 and 72 characters.");
  }
  if (Buffer.byteLength(pw, "utf8") > 72) {
    throw new Error("Password must not exceed 72 UTF-8 bytes.");
  }
  if (
    !/[A-Z]/.test(pw) ||
    !/[a-z]/.test(pw) ||
    !/[0-9]/.test(pw) ||
    !/[^A-Za-z0-9]/.test(pw)
  ) {
    throw new Error(
      "Password must include uppercase, lowercase, number, and special character."
    );
  }
}

async function seedSuperAdmin() {
  if (!MONGO_URI) {
    throw new Error("MONGO_URI (or MONGODB_URI) is not set in environment.");
  }
  if (!rawMobile) {
    throw new Error("SEED_SUPERADMIN_MOBILE is required.");
  }
  if (fullName.length < 1 || fullName.length > 100) {
    throw new Error("SEED_SUPERADMIN_NAME must be 1 to 100 characters.");
  }

  validatePassword(password);

  const normalizedMobile = normalizeMobile(rawMobile, mobileCountry);

  await mongoose.connect(MONGO_URI);

  try {
    const existing = await User.findOne({
      mobileNumber: normalizedMobile,
      role: "superAdmin",
    }).select("_id status");

    if (existing) {
      console.log(
        `Super Admin already exists (${existing.status}) for ${normalizedMobile}. No changes made.`
      );
      return;
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const superAdmin = await User.create({
      fullName,
      mobileNumber: normalizedMobile,
      role: "superAdmin",
      passwordHash,
      createdBy: null,
      status: "active",
      mobileVerifiedAt: new Date(),
      passwordChangedAt: new Date(),
      mustChangePassword,
    });

    console.log("Super Admin created successfully.");
    console.log("ID:", superAdmin._id.toString());
    console.log("Mobile:", superAdmin.mobileNumber);
    console.log("mustChangePassword:", superAdmin.mustChangePassword);
  } finally {
    await mongoose.disconnect();
  }
}

seedSuperAdmin().catch((error) => {
  console.error("Failed to seed Super Admin:", error.message);
  process.exit(1);
});