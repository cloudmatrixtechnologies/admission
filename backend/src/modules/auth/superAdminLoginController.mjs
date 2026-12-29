
import User from "../users/userModel.mjs";
import loginSchema from "./loginSchema.mjs";
import { loginController } from "./loginController.mjs";
import { normalizeMobile } from "../../utils/normalizeMobile.mjs";

export async function superAdminLoginController(req, res, next) {
  try {
    // Validate login details
    const result = loginSchema.safeParse(req.body);

    if (!result.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid login details.",
      });
    }

    const { mobileNumber, mobileCountry } = result.data;

    // Normalize mobile number
    let normalizedMobile;

    try {
      normalizedMobile = normalizeMobile(
        mobileNumber,
        mobileCountry
      );
    } catch {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid mobile number.",
      });
    }

    // Verify Super Admin role
    const user = await User.findOne({
      mobileNumber: normalizedMobile,
      role: "superAdmin",
    }).select("_id");

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Invalid login details.",
      });
    }

    // Reuse existing password, session and JWT authentication
    req.body = result.data;

    return loginController(req, res, next, "superAdmin");
  } catch (error) {
    return next(error);
  }
}
