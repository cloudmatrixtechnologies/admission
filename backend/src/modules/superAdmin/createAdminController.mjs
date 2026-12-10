
import createAdminSchema from "./createAdminSchema.mjs";
import { createAdminAccount } from "./createAdminService.mjs";

export async function createAdminController(req, res, next) {
  try {
    // Validate request data.
    const result = createAdminSchema.safeParse(req.body);

    if (!result.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid admin account details.",
        errors: result.error.issues.map((issue) => ({
          field: issue.path.join("."),
          message: issue.message,
        })),
      });
    }

    // Create the admin account.
    const admin = await createAdminAccount(
      result.data,
      req.user.id
    );

    return res.status(201).json({
      success: true,
      message: "Admin account created successfully.",
      admin,
    });
  } catch (error) {
    if (error.message === "INVALID_MOBILE") {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid mobile number.",
      });
    }

    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "An account already exists with this mobile number.",
      });
    }

    if (error.statusCode) {
      return res.status(error.statusCode).json({
        success: false,
        message: error.message,
      });
    }

    return next(error);
  }
}
