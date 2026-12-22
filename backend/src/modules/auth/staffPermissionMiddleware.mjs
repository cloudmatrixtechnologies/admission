const PERMISSION_ALIASES = {
  viewLeads: ["viewLeads", "viewAllLeads", "viewAssignedLeads"],
};

const allowedStaffPermissions = [
  "viewLeads",
  "viewAllLeads",
  "viewAssignedLeads",
  "updateLeads",
  "acceptCollegeLeads",
  "acceptConsultationLeads",
  "viewStudents",
  "viewCertificates",
  "manageFollowUps",
];

export function requireStaffPermission(permission) {
  if (!allowedStaffPermissions.includes(permission)) {
    throw new Error("Invalid staff permission configuration.");
  }

  const keysToCheck = PERMISSION_ALIASES[permission] || [permission];

  return function staffPermissionAuthorization(req, res, next) {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "Authentication required. Please log in.",
      });
    }

    if (!["collegeStaff", "consultationStaff"].includes(req.user.role)) {
      return next();
    }

    const userPermissions = req.user.permissions || {};
    const hasPermission = keysToCheck.some((key) => Boolean(userPermissions[key]));

    if (!hasPermission) {
      return res.status(403).json({
        success: false,
        message: "You do not have permission to access this resource.",
      });
    }

    return next();
  };
}