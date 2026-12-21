import { z } from "zod";

const mobileFields = {
  mobileNumber: z.string().trim().min(1).max(30),

  mobileCountry: z.string().trim().length(2).optional(),
};

// 1. Request an OTP for the Student login mobile.
export const requestStudentMobileOtpSchema = z
  .object(mobileFields)
  .strict();

// 2. Verify the OTP sent to the Student mobile.
export const verifyStudentMobileOtpSchema = z
  .object({
    ...mobileFields,

    otp: z
      .string()
      .regex(/^\d{6}$/, "OTP must contain exactly 6 digits."),
  })
  .strict();

// 3. Confirm Student login setup using the Parent's current password.
export const confirmStudentLoginSetupSchema = z
  .object({
    ...mobileFields,

    verificationToken: z
      .string()
      .regex(/^[A-Za-z0-9_-]{43}$/, "Invalid verification token."),

    currentPassword: z
      .string()
      .min(1, "Current password is required.")
      .max(128, "Password is too long."),
  })
  .strict();