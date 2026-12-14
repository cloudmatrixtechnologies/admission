
import Lead from "../leads/leadModel.mjs";

const getAssignedLeads = async () => {
  const assignedLeads = await Lead.find({
    assignedTelecaller: { $exists: true, $ne: null },
  })
    .populate("assignedTelecaller", "fullName mobileNumber")
    .sort({ assignedAt: -1 })
    .lean();

  return {
    assignedLeadsCount: assignedLeads.length,
    assignedLeads,
  };
};

export default getAssignedLeads;
