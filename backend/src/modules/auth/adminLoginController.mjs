
import User from "../users/userModel.mjs";
import loginSchema from "./loginSchema.mjs";
import { loginController } from "./loginController.mjs";
import { normalizeMobile } from "../../utils/normalizeMobile.mjs";

const allowedAdminRoles = [
    "managerAdmin",
    "telecaller",
    "collegeAdmin",
    "collegeStaff",
    "consultationAdmin",
    "consultationStaff",
];
export function createAdminLoginController(requiredRole) {
    if (!allowedAdminRoles.includes(requiredRole)) {
        throw new Error("Invalid admin role configuration.");
    }

    return async function adminLoginController(req, res, next) {
        try {
            const result = loginSchema.safeParse(req.body);

            if (!result.success) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid login details.",
                });
            }

            const {
                mobileNumber,
                mobileCountry,
            } = result.data;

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

            const user = await User.findOne({
                mobileNumber: normalizedMobile,
                role: requiredRole,
            }).select("_id");

            if (!user) {
                return res.status(401).json({
                    success: false,
                    message: "Invalid mobile number or password.",
                });
            }

            req.body = result.data;

            return loginController(req, res, next, requiredRole);
        } catch (error) {
            return next(error);
        }
    };
}

export const managerAdminLoginController =
    createAdminLoginController("managerAdmin");

export const telecallerLoginController =
    createAdminLoginController("telecaller");

export const collegeAdminLoginController =
    createAdminLoginController("collegeAdmin");

export const collegeStaffLoginController =
    createAdminLoginController("collegeStaff");

export const consultationAdminLoginController =
    createAdminLoginController("consultationAdmin");

    export const consultationStaffLoginController =
    createAdminLoginController("consultationStaff");
