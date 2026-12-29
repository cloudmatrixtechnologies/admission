
import { z } from "zod";

export const forgotPasswordSchema = z.strictObject({
  email: z.string().trim().email().optional(),
  mobileNumber: z.string().trim().min(5).max(20).optional(),
}).refine(
  (data) => Boolean(data.email || data.mobileNumber),
  {
    message: "Email or mobile number is required.",
  }
);

export const verifyOtpSchema = z.strictObject({
  recoveryId: z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid recovery ID."),
  otp: z.string().regex(/^\d{6}$/, "OTP must contain 6 digits."),
});

export const resetPasswordSchema = z.strictObject({
  recoveryId: z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid recovery ID."),
  newPassword: z.string().min(8).max(128),
  confirmPassword: z.string().min(8).max(128),
}).refine(
  (data) => data.newPassword === data.confirmPassword,
  {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  }
);

export const resendOtpSchema = z.strictObject({
  recoveryId: z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid recovery ID."),
});
