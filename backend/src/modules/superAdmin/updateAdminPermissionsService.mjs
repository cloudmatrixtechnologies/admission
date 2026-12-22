import User from "../users/userModel.mjs";

export async function updateAdminPermissions(adminId, permissions) {
  const admin = await User.findById(adminId);

  if (!admin) {
    const error = new Error("Admin account not found.");
    error.statusCode = 404;
    throw error;
  }

  const allowedRoles = [
    "managerAdmin",
    "telecaller",
    "collegeAdmin",
    "consultationAdmin",
  ];

  if (!allowedRoles.includes(admin.role)) {
    const error = new Error("This account cannot receive these permissions.");
    error.statusCode = 403;
    throw error;
  }

  const rolePermissions = {
    managerAdmin: [
      "viewAllLeads",
      "updateLeads",
      "viewStudents",
      "viewCertificates",
      "manageFollowUps",
    ],

    telecaller: [
      "viewAssignedLeads",
      "updateLeads",
      "manageFollowUps",
    ],

    collegeAdmin: [
      "viewAssignedLeads",
      "updateLeads",
      "acceptCollegeLeads",
      "viewStudents",
      "viewCertificates",
    ],

    consultationAdmin: [
      "viewAssignedLeads",
      "updateLeads",
      "acceptConsultationLeads",
      "manageFollowUps",
    ],
  };

  const allowedPermissions = rolePermissions[admin.role];

  const invalidPermissions = Object.keys(permissions).filter(
    (permission) => !allowedPermissions.includes(permission)
  );

  if (invalidPermissions.length > 0) {
    const error = new Error(
      `These permissions are not allowed for ${admin.role}: ${invalidPermissions.join(", ")}`
    );
    error.statusCode = 400;
    throw error;
  }

  const currentPermissions =
    typeof admin.permissions?.toObject === "function"
      ? admin.permissions.toObject()
      : { ...(admin.permissions || {}) };

  admin.permissions = {
    ...currentPermissions,
    ...permissions,
  };
  admin.markModified("permissions");

  await admin.save();

  return {
    id: admin._id.toString(),
    fullName: admin.fullName,
    role: admin.role,
    permissions: admin.permissions,
  };
}