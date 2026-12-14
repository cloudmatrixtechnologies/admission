
import mongoose from "mongoose";

import Lead from "../leads/leadModel.mjs";
import User from "../users/userModel.mjs";

const createError = (message, statusCode) =>
  Object.assign(new Error(message), { statusCode });

const bulkAssignLeads = async (
  leadIds,
  telecallerId,
  managerId
) => {
  if (
    !Array.isArray(leadIds) ||
    leadIds.length === 0 ||
    leadIds.some((leadId) => !mongoose.isValidObjectId(leadId)) ||
    new Set(leadIds.map(String)).size !== leadIds.length
  ) {
    throw createError("Invalid lead IDs", 400);
  }

  if (
    !mongoose.isValidObjectId(telecallerId) ||
    !mongoose.isValidObjectId(managerId)
  ) {
    throw createError("Invalid Telecaller or Manager ID", 400);
  }

  const manager = await User.findOne({
    _id: managerId,
    role: "managerAdmin",
    status: "active",
  });

  if (!manager) {
    throw createError("Active Manager Admin not found", 403);
  }

  const telecaller = await User.findOne({
    _id: telecallerId,
    role: "telecaller",
    status: "active",
  });

  if (!telecaller) {
    throw createError("Active Telecaller not found", 404);
  }

  const leads = await Lead.find({
    _id: { $in: leadIds },
    isActive: true,
  });

  if (leads.length !== leadIds.length) {
    throw createError(
      "One or more leads were not found or inactive",
      404
    );
  }

  const assignedAt = new Date();

  const bulkOperations = leads.map((lead) => ({
    updateOne: {
      filter: {
        _id: lead._id,
        isActive: true,
      },
      update: {
        $set: {
          assignedTelecaller: telecallerId,
          assignedBy: managerId,
          assignedAt,
          status: "assigned",
        },
        $push: {
          history: {
            action: "assigned_to_telecaller",
            previousStatus: lead.status,
            newStatus: "assigned",
            performedBy: managerId,
          },
        },
      },
    },
  }));

  await Lead.bulkWrite(bulkOperations);

  const assignedLeads = await Lead.find({
    _id: { $in: leadIds },
  })
    .populate("assignedTelecaller", "fullName mobileNumber")
    .lean();

  return {
    assignedCount: assignedLeads.length,
    assignedLeads,
  };
};

export default bulkAssignLeads;
