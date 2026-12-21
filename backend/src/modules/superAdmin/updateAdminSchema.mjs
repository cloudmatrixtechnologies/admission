import { z } from "zod";

const updateAdminSchema = z
  .strictObject({
    fullName: z.string().trim().min(1).max(100).optional(),

    mobileNumber: z.string().trim().min(1).max(30).optional(),

    mobileCountry: z
      .string()
      .trim()
      .length(2)
      .toUpperCase()
      .optional(),

    status: z.enum(["active", "blocked"]).optional(),
  })
  .refine(
    (data) => Object.keys(data).length > 0,
    {
      message: "At least one field is required to update.",
    }
  );

export default updateAdminSchema;