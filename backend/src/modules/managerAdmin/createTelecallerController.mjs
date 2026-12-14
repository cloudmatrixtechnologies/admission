
import createTelecallerSchema from "./createTelecallerSchema.mjs";

import {
  createTelecallerAccount,
} from "./createTelecallerService.mjs";

export async function createTelecallerController(req, res, next) {
  try {
    const result = createTelecallerSchema.safeParse(req.body);

    if (!result.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid telecaller account details.",
        errors: result.error.issues.map((issue) => ({
          field: issue.path.join("."),
          message: issue.message,
        })),
      });
    }

    const telecaller = await createTelecallerAccount(
      result.data
    );

    return res.status(201).json({
      success: true,
      message: "Telecaller account created successfully.",
      data: telecaller,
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
