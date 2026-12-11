
import User from "../users/userModel.mjs";
import Lead from "../leads/leadModel.mjs";

const getManagerDashboard = async () => {
  const [
    totalTelecallers,
    totalLeads,
    totalAssignedLeads,
    recentLeads,
  ] = await Promise.all([
    User.countDocuments({
      role: "telecaller",
      status: "active",
    }),

    Lead.countDocuments(),

    Lead.countDocuments({
      assignedTelecaller: { $ne: null },
    }),

    Lead.find()
      .sort({ createdAt: -1 })
      .limit(5)
      .lean(),
  ]);

  return {
    totalTelecallers,
    totalLeads,
    totalAssignedLeads,
    recentLeadsCount: recentLeads.length,
    recentLeads,
  };
};

export default getManagerDashboard;
