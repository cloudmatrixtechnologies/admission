
import Lead from "../leads/leadModel.mjs";

const getUnassignedLeads = async () => {
  const unassignedLeads = await Lead.find({
    $or: [
      { assignedTelecaller: null },
      { assignedTelecaller: { $exists: false } },
    ],
  })
    .sort({ createdAt: -1 })
    .lean();

  return {
    unassignedLeadsCount: unassignedLeads.length,
    unassignedLeads,
  };
};

export default getUnassignedLeads;
