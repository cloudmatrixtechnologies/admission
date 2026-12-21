
import { z } from "zod";

export const deletionRequestSchema = z
  .object({})
  .strict();
export const deletionOtpRequestSchema = z.object({}).strict();
export const deletionConfirmationSchema = z
  .object({
    currentPassword: z.string().min(1).max(128),
    otp: z.string().regex(/^\d{6}$/),
  })
  .strict();

export const deletionCancelSchema = z
  .object({
    requestId: z.string().regex(/^[0-9a-fA-F]{24}$/),
  })
  .strict();
