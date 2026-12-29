import User from "../users/userModel.mjs";
import Lead from "../leads/leadModel.mjs";

export async function getSuperAdminDashboardController(req, res, next) {
  try {
    const [
      totalAdmins,
      activeAdmins,
      blockedAdmins,
      totalLeads,
      newLeads,
      convertedLeads,
    ] = await Promise.all([
      User.countDocuments({
        role: { $ne: "student" },
      }),
      User.countDocuments({
        role: { $ne: "student" },
        status: "active",
      }),
      User.countDocuments({
        role: { $ne: "student" },
        status: "blocked",
      }),
      Lead.countDocuments(),
      Lead.countDocuments({ status: "new" }),
      Lead.countDocuments({ status: "converted" }),
    ]);

    return res.status(200).json({
      success: true,
      message: "Super Admin dashboard fetched successfully.",
      data: {
        admins: {
          total: totalAdmins,
          active: activeAdmins,
          blocked: blockedAdmins,
        },
        leads: {
          total: totalLeads,
          new: newLeads,
          converted: convertedLeads,
        },
      },
    });
  } catch (error) {
    next(error);
  }
}