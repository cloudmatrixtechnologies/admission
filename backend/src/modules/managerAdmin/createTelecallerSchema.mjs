
import { z } from "zod";

const passwordSchema = z
  .string()
  .min(8, "Password must contain at least 8 characters.")
  .max(72, "Password must not exceed 72 characters.")
  .regex(/[A-Z]/, "Password must contain an uppercase letter.")
  .regex(/[a-z]/, "Password must contain a lowercase letter.")
  .regex(/[0-9]/, "Password must contain a number.")
  .regex(/[^A-Za-z0-9]/, "Password must contain a special character.");

const createTelecallerSchema = z
  .strictObject({
    fullName: z
      .string()
      .trim()
      .min(1, "Full name is required.")
      .max(100, "Full name is too long."),

    mobileNumber: z
      .string()
      .trim()
      .min(1, "Mobile number is required.")
      .max(30, "Invalid mobile number."),

    mobileCountry: z
      .string()
      .trim()
      .length(2, "Country must be a two-letter ISO code.")
      .toUpperCase()
      .optional(),

    passwordMode: z.enum(["auto", "manual"]),

    password: passwordSchema.optional(),
  })
  .refine(
    (data) =>
      data.passwordMode === "auto" ||
      Boolean(data.password),
    {
      message: "Password is required for manual password mode.",
      path: ["password"],
    }
  );

export default createTelecallerSchema;
