
import User from "../users/userModel.mjs";
import { normalizeMobile } from "../../utils/normalizeMobile.mjs";

export async function updateAdminAccount(adminId, adminData) {
  const admin = await User.findById(adminId);

  if (!admin) {
    const error = new Error("Admin account not found.");
    error.statusCode = 404;
    throw error;
  }

  const allowedRoles = [
    "managerAdmin",
    "collegeAdmin",
    "consultationAdmin",
  ];

  if (!allowedRoles.includes(admin.role)) {
    const error = new Error("This account is not an admin account.");
    error.statusCode = 403;
    throw error;
  }

  if (adminData.fullName !== undefined) {
    admin.fullName = adminData.fullName;
  }

  if (adminData.mobileNumber !== undefined) {
    const normalizedMobile = normalizeMobile(
      adminData.mobileNumber,
      adminData.mobileCountry
    );

    const existingUser = await User.findOne({
      mobileNumber: normalizedMobile,
      _id: { $ne: adminId },
    }).select("_id");

    if (existingUser) {
      const error = new Error(
        "An account already exists with this mobile number."
      );
      error.statusCode = 409;
      throw error;
    }

    admin.mobileNumber = normalizedMobile;
  }

  if (adminData.status !== undefined) {
    admin.status = adminData.status;
  }

  await admin.save();

  return {
    id: admin._id.toString(),
    fullName: admin.fullName,
    mobileNumber: admin.mobileNumber,
    role: admin.role,
    status: admin.status,
  };
}
