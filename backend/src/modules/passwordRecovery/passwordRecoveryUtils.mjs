
import crypto from "crypto";

export function generateOtp() {
  return crypto.randomInt(100000, 1000000).toString();
}

export function hashOtp(otp) {
  return crypto
    .createHash("sha256")
    .update(otp)
    .digest("hex");
}

export function verifyOtpHash(otp, otpHash) {
  const inputHash = Buffer.from(hashOtp(otp), "hex");
  const storedHash = Buffer.from(otpHash, "hex");

  if (inputHash.length !== storedHash.length) {
    return false;
  }

  return crypto.timingSafeEqual(inputHash, storedHash);
}

export function generateResetToken() {
  return crypto.randomBytes(32).toString("hex");
}

export function getOtpExpiry() {
  return new Date(Date.now() + 5 * 60 * 1000);
}
