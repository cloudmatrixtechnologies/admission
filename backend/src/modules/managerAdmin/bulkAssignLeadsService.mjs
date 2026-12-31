import mongoose from "mongoose";

import Lead from "../leads/leadModel.mjs";
import User from "../users/userModel.mjs";

const createError = (message, statusCode) =>
  Object.assign(new Error(message), { statusCode });

const ALLOWED_TARGET_ROLES = [
  "telecaller",
  "collegeAdmin",
  "consultationAdmin",
];

const bulkAssignLeads = async (
  leadIds,
  targetId,
  managerId,
  targetRole = "telecaller"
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
    !mongoose.isValidObjectId(targetId) ||
    !mongoose.isValidObjectId(managerId)
  ) {
    throw createError("Invalid Assignee or Manager ID", 400);
  }

  if (!ALLOWED_TARGET_ROLES.includes(targetRole)) {
    throw createError("Invalid target role", 400);
  }

  const manager = await User.findOne({
    _id: managerId,
    role: "managerAdmin",
    status: "active",
  });

  if (!manager) {
    throw createError("Active Manager Admin not found", 403);
  }

  const assignee = await User.findOne({
    _id: targetId,
    role: targetRole,
    status: "active",
  });

  if (!assignee) {
    throw createError(`Active ${targetRole} not found`, 404);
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
  const isTelecaller = targetRole === "telecaller";

  const bulkOperations = leads.map((lead) => ({
    updateOne: {
      filter: {
        _id: lead._id,
        isActive: true,
      },
      update: {
        $set: isTelecaller
          ? {
              assignedTelecaller: targetId,
              assignedBy: managerId,
              assignedAt,
              status: "assigned",
            }
          : {
              assignedAdmin: targetId,
              assignedAdminRole: targetRole,
              assignedBy: managerId,
              assignedAt,
              status: "shared",
            },
        $push: {
          history: {
            action: isTelecaller
              ? "assigned_to_telecaller"
              : `shared_with_${targetRole}`,
            previousStatus: lead.status,
            newStatus: isTelecaller ? "assigned" : "shared",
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
    .populate("assignedAdmin", "fullName mobileNumber role")
    .lean();

  return {
    assignedCount: assignedLeads.length,
    assignedLeads,
  };
};

export default bulkAssignLeads;