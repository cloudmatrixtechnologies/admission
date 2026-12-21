import updateAdminStatusSchema from "./updateAdminStatusSchema.mjs";
import { updateAdminAccount } from "./updateAdminService.mjs";

export async function updateAdminStatusController(req, res, next) {
  try {
    const validationResult = updateAdminStatusSchema.safeParse(req.body);

    if (!validationResult.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid admin status.",
        errors: validationResult.error.issues.map((issue) => ({
          field: issue.path.join("."),
          message: issue.message,
        })),
      });
    }

    const updatedAdmin = await updateAdminAccount(
      req.params.adminId,
      validationResult.data
    );

    return res.status(200).json({
      success: true,
      message: "Admin status updated successfully.",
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