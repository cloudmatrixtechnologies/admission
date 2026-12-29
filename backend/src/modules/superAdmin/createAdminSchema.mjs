
import { z } from "zod";

const passwordSchema = z
  .string()
  .min(8, "Password must contain at least 8 characters.")
  .max(72, "Password must not exceed 72 characters.")
  .regex(/[A-Z]/, "Password must contain an uppercase letter.")
  .regex(/[a-z]/, "Password must contain a lowercase letter.")
  .regex(/[0-9]/, "Password must contain a number.")
  .regex(/[^A-Za-z0-9]/, "Password must contain a special character.");

const createAdminSchema = z
  .strictObject({
    fullName: z.string().trim().min(1).max(100),

    mobileNumber: z.string().trim().min(1).max(30),

    mobileCountry: z
      .string()
      .trim()
      .length(2)
      .toUpperCase()
      .optional(),

    role: z.enum([  "superAdmin","managerAdmin","collegeAdmin", "consultationAdmin"]),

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

export default createAdminSchema;
