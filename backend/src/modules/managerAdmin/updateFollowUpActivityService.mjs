
import mongoose from "mongoose";

import Lead from "../leads/leadModel.mjs";

const updateFollowUpActivity = async (
  leadId,
  followUpId,
  managerId,
  updateData
) => {
  if (
    !mongoose.isValidObjectId(leadId) ||
    !mongoose.isValidObjectId(followUpId) ||
    !mongoose.isValidObjectId(managerId)
  ) {
    throw Object.assign(new Error("Invalid ID"), {
      statusCode: 400,
    });
  }

  const allowedStatuses = ["pending", "completed", "missed"];

  if (
    updateData.status &&
    !allowedStatuses.includes(updateData.status)
  ) {
    throw Object.assign(new Error("Invalid follow-up status"), {
      statusCode: 400,
    });
  }

  if (updateData.followUpDate !== undefined) {
    const followUpDate = new Date(updateData.followUpDate);

    if (Number.isNaN(followUpDate.getTime())) {
      throw Object.assign(new Error("Invalid follow-up date"), {
        statusCode: 400,
      });
    }
  }

  if (
    updateData.status === undefined &&
    updateData.followUpDate === undefined &&
    updateData.notes === undefined
  ) {
    throw Object.assign(new Error("No follow-up details provided"), {
      statusCode: 400,
    });
  }

  const lead = await Lead.findOne({
    _id: leadId,
    isActive: true,
  });

  if (!lead) {
    return null;
  }

  const followUp = lead.followUps.id(followUpId);

  if (!followUp) {
    return null;
  }

  const previousStatus = followUp.status;

  if (updateData.status !== undefined) {
    followUp.status = updateData.status;
  }

  if (updateData.followUpDate !== undefined) {
    followUp.followUpDate = new Date(updateData.followUpDate);
  }

  if (updateData.notes !== undefined) {
    followUp.notes = updateData.notes;
  }

  lead.history.push({
    action: "follow_up_updated",
    previousStatus,
    newStatus: followUp.status,
    remarks: "Follow-up details updated by Manager Admin",
    performedBy: managerId,
  });

  await lead.save();

  return {
    leadId: lead._id,
    followUp,
  };
};

export default updateFollowUpActivity;
