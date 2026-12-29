
import mongoose from "mongoose";
import Lead from "../leads/leadModel.mjs";
import Student from "../students/studentModel.mjs";
import College from "../colleges/collegeModel.mjs";

const createError = (message, statusCode = 500) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

// Get telecaller dashboard.
export const getTelecallerDashboard = async (telecallerId) => {
  if (!mongoose.isValidObjectId(telecallerId)) {
    throw createError("Invalid telecaller ID.", 400);
  }

  const assignedLeadFilter = {
    assignedTelecaller: new mongoose.Types.ObjectId(telecallerId),
    isActive: true,
  };

  const [
    totalAssignedLeads,
    newLeads,
    contactedLeads,
    interestedLeads,
    notInterestedLeads,
    followUpLeads,
    todayFollowUps,
  ] = await Promise.all([
    Lead.countDocuments(assignedLeadFilter),
    Lead.countDocuments({
      ...assignedLeadFilter,
      status: "assigned",
    }),
    Lead.countDocuments({
      ...assignedLeadFilter,
      callStatus: "connected",
    }),
    Lead.countDocuments({
      ...assignedLeadFilter,
      status: "interested",
    }),
    Lead.countDocuments({
      ...assignedLeadFilter,
      status: "not_interested",
    }),
    Lead.countDocuments({
      ...assignedLeadFilter,
      status: "follow_up",
    }),
    Lead.countDocuments({
      ...assignedLeadFilter,
      followUps: {
        $elemMatch: {
          status: "pending",
          followUpDate: {
            $gte: new Date(new Date().setHours(0, 0, 0, 0)),
            $lt: new Date(new Date().setHours(24, 0, 0, 0)),
          },
        },
      },
    }),
  ]);

  return {
    totalAssignedLeads,
    newLeads,
    contactedLeads,
    interestedLeads,
    notInterestedLeads,
    followUpLeads,
    todayFollowUps,
  };
};

// Get assigned leads with student and parent details.
export const getTelecallerAssignedLeads = async (
  telecallerId,
  filters = {}
) => {
  if (!mongoose.isValidObjectId(telecallerId)) {
    throw createError("Invalid telecaller ID.", 400);
  }

  const query = {
    assignedTelecaller: new mongoose.Types.ObjectId(telecallerId),
    isActive: true,
  };

  if (filters.callStatus) {
    query.callStatus = filters.callStatus;
  }

  if (filters.collegeId) {
    if (!mongoose.isValidObjectId(filters.collegeId)) {
      throw createError("Invalid college ID.", 400);
    }

    query.interestedColleges = new mongoose.Types.ObjectId(
      filters.collegeId
    );
  }

  const leads = await Lead.find(query)
    .populate({
      path: "student",
      model: Student,
      select: "studentId fullName email studentMobile dateOfBirth gender academic parentUser",
    })
    .populate({
      path: "interestedColleges",
      model: College,
      select: "collegeName category district state",
    })
    .populate({
      path: "followUps.createdBy",
      select: "fullName role",
    })
    .sort({ assignedAt: -1, createdAt: -1 })
    .lean();

  return leads;
};

// Get telecaller follow-ups.
export const getTelecallerFollowUps = async (
  telecallerId,
  filters = {}
) => {
  if (!mongoose.isValidObjectId(telecallerId)) {
    throw createError("Invalid telecaller ID.", 400);
  }

  const query = {
   assignedTelecaller: new mongoose.Types.ObjectId(telecallerId), // "6b24605a384b4937cc1cf9c7"
  isActive: true,
    followUps: {
      $elemMatch: {},
    },
  };

  if (filters.status) {
    const allowedStatuses = [
      "pending",
      "completed",
      "missed",
    ];

    if (!allowedStatuses.includes(filters.status)) {
      throw createError("Invalid follow-up status.", 400);
    }

    query.followUps.$elemMatch.status = filters.status;
  }

  if (filters.timeSlot) {
    const allowedTimeSlots = [
      "morning",
      "afternoon",
      "evening",
    ];

    if (!allowedTimeSlots.includes(filters.timeSlot)) {
      throw createError("Invalid follow-up time slot.", 400);
    }

    query.followUps.$elemMatch.timeSlot = filters.timeSlot;
  }

  const leads = await Lead.find(query)
    .populate({
      path: "student",
      model: Student,
      select: "studentId fullName email dateOfBirth gender",
    })
    .populate({
      path: "interestedColleges",
      model: College,
      select: "collegeName category",
    })
    .lean();

  const followUps = [];

  for (const lead of leads) {
    for (const followUp of lead.followUps || []) {
      if (
        filters.status &&
        followUp.status !== filters.status
      ) {
        continue;
      }

      if (
        filters.timeSlot &&
        followUp.timeSlot !== filters.timeSlot
      ) {
        continue;
      }

      followUps.push({
        leadId: lead._id,
        student: lead.student,
        interestedColleges: lead.interestedColleges,
        followUp,
      });
    }
  }

  followUps.sort(
    (first, second) =>
      new Date(first.followUp.followUpDate) -
      new Date(second.followUp.followUpDate)
  );

  return followUps;
};

// Get colleges available for telecaller filters.
export const getTelecallerColleges = async () => {
  const colleges = await College.find({
    status: "active",
    approvalStatus: "approved",
    visibility: "published",
  })
    .select("_id collegeName category district state")
    .sort({ collegeName: 1 })
    .lean();

  return colleges;
};
