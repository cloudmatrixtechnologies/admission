import updateAdminPermissionsSchema from "./updateAdminPermissionsSchema.mjs";
import { updateAdminPermissions } from "./updateAdminPermissionsService.mjs";

export async function updateAdminPermissionsController(req, res, next) {
  try {
    const validationResult = updateAdminPermissionsSchema.safeParse(req.body);

    if (!validationResult.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid admin permissions.",
        errors: validationResult.error.issues.map((issue) => ({
          field: issue.path.join("."),
          message: issue.message,
        })),
      });
    }

    const updatedAdmin = await updateAdminPermissions(
      req.params.adminId,
      validationResult.data.permissions
    );

    return res.status(200).json({
      success: true,
      message: "Admin permissions updated successfully.",
      admin: updatedAdmin,
    });
  } catch (error) {
    if (error.name === "CastError") {
      return res.status(400).json({
        success: false,
        message: "Invalid admin ID.",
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