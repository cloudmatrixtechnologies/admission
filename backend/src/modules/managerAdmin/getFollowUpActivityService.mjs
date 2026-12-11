
import mongoose from "mongoose";

import Lead from "../leads/leadModel.mjs";

const getFollowUpActivity = async (filters = {}) => {
  const searchFilters = {
    isActive: true,
    "followUps.0": { $exists: true },
  };

  if (filters.telecallerId) {
    if (!mongoose.isValidObjectId(filters.telecallerId)) {
      throw Object.assign(new Error("Invalid Telecaller ID"), {
        statusCode: 400,
      });
    }

    searchFilters.assignedTelecaller = filters.telecallerId;
  }

  const leads = await Lead.find(searchFilters)
    .populate("student")
    .populate("assignedTelecaller", "fullName mobileNumber")
    .populate("followUps.createdBy", "fullName")
    .sort({ updatedAt: -1 })
    .lean();

  let followUpActivity = leads.flatMap((lead) =>
    lead.followUps.map((followUp) => ({
      leadId: lead._id,
      student: lead.student,
      telecaller: lead.assignedTelecaller,
      followUpId: followUp._id,
      followUpDate: followUp.followUpDate,
      notes: followUp.notes,
      status: followUp.status,
      createdBy: followUp.createdBy,
      createdAt: followUp.createdAt,
    }))
  );

  if (filters.status) {
    const allowedStatuses = ["pending", "completed", "missed"];

    if (!allowedStatuses.includes(filters.status)) {
      throw Object.assign(new Error("Invalid follow-up status"), {
        statusCode: 400,
      });
    }

    followUpActivity = followUpActivity.filter(
      (followUp) => followUp.status === filters.status
    );
  }

  return {
    totalFollowUps: followUpActivity.length,
    pendingCount: followUpActivity.filter(
      (followUp) => followUp.status === "pending"
    ).length,
    completedCount: followUpActivity.filter(
      (followUp) => followUp.status === "completed"
    ).length,
    missedCount: followUpActivity.filter(
      (followUp) => followUp.status === "missed"
    ).length,
    followUpActivity,
  };
};

export default getFollowUpActivity;
