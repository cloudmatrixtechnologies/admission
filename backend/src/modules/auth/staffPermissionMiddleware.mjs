
const allowedStaffPermissions = [
  "viewLeads",
  "updateLeads",
  "viewStudents",
  "viewCertificates",
  "manageFollowUps",
];

export function requireStaffPermission(permission) {
  if (!allowedStaffPermissions.includes(permission)) {
    throw new Error("Invalid staff permission configuration.");
  }

  return function staffPermissionAuthorization(req, res, next) {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "Authentication required. Please log in.",
      });
    }

if (
    !["collegeStaff", "consultationStaff"].includes(req.user.role)
) {
    return next();
}


    if (!req.user.permissions?.[permission]) {
      return res.status(403).json({
        success: false,
        message: "You do not have permission to access this resource.",
      });
    }

    return next();
  };
}
