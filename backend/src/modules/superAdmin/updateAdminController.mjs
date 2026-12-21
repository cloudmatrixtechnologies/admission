import updateAdminSchema from "./updateAdminSchema.mjs";
import { updateAdminAccount } from "./updateAdminService.mjs";

export async function updateAdminController(req, res, next) {
  try {
    const validationResult = updateAdminSchema.safeParse(req.body);

    if (!validationResult.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid admin account details.",
        errors: validationResult.error.issues.map((issue) => ({
          field: issue.path.join("."),
          message: issue.message,
        })),
      });
    }

    const adminId = req.params.adminId;

    const updatedAdmin = await updateAdminAccount(
      adminId,
      validationResult.data
    );

    return res.status(200).json({
      success: true,
      message: "Admin account updated successfully.",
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