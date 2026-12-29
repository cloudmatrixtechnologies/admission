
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


// Get assigned leads with search and pagination.
export const getTelecallerAssignedLeads = async (
  telecallerId,
  filters = {}
) => {
  if (!mongoose.isValidObjectId(telecallerId)) {
    throw createError("Invalid telecaller ID.", 400);
  }

  const page = Number(filters.page) || 1;
  const limit = Number(filters.limit) || 10;

  if (
    !Number.isInteger(page) ||
    page < 1 ||
    !Number.isInteger(limit) ||
    limit < 1 ||
    limit > 100
  ) {
    throw createError("Invalid pagination values.", 400);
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

  // Search student details.
  if (filters.search?.trim()) {
    const search = filters.search.trim();

    if (search.length > 100) {
      throw createError("Search text is too long.", 400);
    }

    const escapedSearch = search.replace(
      /[.*+?^${}()|[\]\\]/g,
      "\\$&"
    );

    const searchRegex = new RegExp(escapedSearch, "i");

    const matchingStudents = await Student.find({
      $or: [
        { fullName: searchRegex },
        { studentId: searchRegex },
        { email: searchRegex },
        { studentMobile: searchRegex },
      ],
    }).select("_id").lean();

    query.student = {
      $in: matchingStudents.map((student) => student._id),
    };
  }

  const skip = (page - 1) * limit;

  const [leads, totalLeads] = await Promise.all([
    Lead.find(query)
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
      .skip(skip)
      .limit(limit)
      .lean(),

    Lead.countDocuments(query),
  ]);

  return {
    leads,
    pagination: {
      totalLeads,
      currentPage: page,
      limit,
      totalPages: Math.ceil(totalLeads / limit),
      hasNextPage: page * limit < totalLeads,
      hasPreviousPage: page > 1,
    },
  };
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
// Get single assigned lead details.
export const getTelecallerLeadDetails = async (
  telecallerId,
  leadId
) => {
  if (!mongoose.isValidObjectId(telecallerId)) {
    throw createError("Invalid telecaller ID.", 400);
  }

  if (!mongoose.isValidObjectId(leadId)) {
    throw createError("Invalid lead ID.", 400);
  }

  const lead = await Lead.findOne({
    _id: leadId,
    assignedTelecaller: telecallerId,
    isActive: true,
  })
    .populate({
      path: "student",
      model: Student,
    })
    .populate({
      path: "interestedColleges",
      model: College,
    })
    .populate("followUps.createdBy", "fullName role")
    .lean();

  if (!lead) {
    throw createError("Assigned lead not found.", 404);
  }

  return lead;
};

// Update telecaller lead call status.
export const updateTelecallerCallStatus = async (
  telecallerId,
  leadId,
  data
) => {
  if (!mongoose.isValidObjectId(telecallerId)) {
    throw createError("Invalid telecaller ID.", 400);
  }

  if (!mongoose.isValidObjectId(leadId)) {
    throw createError("Invalid lead ID.", 400);
  }

  const allowedOutcomes = [
    "connected",
    "follow_up",
    "not_interested",
    "busy",
    "no_answer",
  ];

  if (!data || !allowedOutcomes.includes(data.outcome)) {
    throw createError("Invalid call outcome.", 400);
  }

  if (
    data.remarks !== undefined &&
    (typeof data.remarks !== "string" || data.remarks.length > 1000)
  ) {
    throw createError("Remarks must be a string with maximum 1000 characters.", 400);
  }

  const callStatusMap = {
    connected: "connected",
    follow_up: "follow_up_required",
    not_interested: "not_interested",
    busy: "not_connected",
    no_answer: "not_connected",
  };

  const lead = await Lead.findOne({
    _id: leadId,
    assignedTelecaller: telecallerId,
    isActive: true,
  });

  if (!lead) {
    throw createError("Assigned lead not found.", 404);
  }

  const previousStatus = lead.status;
  const remarks = data.remarks?.trim() || "";

  lead.callStatus = callStatusMap[data.outcome];

  if (data.outcome === "connected") {
    lead.status = "contacted";
  } else if (data.outcome === "follow_up") {
    lead.status = "follow_up";
  } else if (data.outcome === "not_interested") {
    lead.status = "not_interested";
  }

  lead.callLogs.push({
    outcome: data.outcome,
    remarks,
    calledAt: new Date(),
    calledBy: telecallerId,
  });

  lead.history.push({
    action: "Telecaller updated call status",
    previousStatus,
    newStatus: lead.status,
    remarks,
    performedBy: telecallerId,
    performedByType: "user",
  });

  await lead.save();

  return lead;
};
// Create telecaller lead follow-up.
export const createTelecallerFollowUp = async (
  telecallerId,
  leadId,
  data
) => {
  if (!mongoose.isValidObjectId(telecallerId)) {
    throw createError("Invalid telecaller ID.", 400);
  }

  if (!mongoose.isValidObjectId(leadId)) {
    throw createError("Invalid lead ID.", 400);
  }

  if (!data || !data.followUpDate) {
    throw createError("Follow-up date is required.", 400);
  }

  const followUpDate = new Date(data.followUpDate);

  if (Number.isNaN(followUpDate.getTime())) {
    throw createError("Invalid follow-up date.", 400);
  }

  if (followUpDate <= new Date()) {
    throw createError("Follow-up date must be in the future.", 400);
  }

  const allowedTimeSlots = [
    "morning",
    "afternoon",
    "evening",
  ];

  if (
    data.timeSlot &&
    !allowedTimeSlots.includes(data.timeSlot)
  ) {
    throw createError("Invalid follow-up time slot.", 400);
  }

  if (
    data.notes !== undefined &&
    (typeof data.notes !== "string" || data.notes.length > 1000)
  ) {
    throw createError("Notes must be a string with maximum 1000 characters.", 400);
  }

  const lead = await Lead.findOne({
    _id: leadId,
    assignedTelecaller: telecallerId,
    isActive: true,
  });

  if (!lead) {
    throw createError("Assigned lead not found.", 404);
  }

  const previousStatus = lead.status;

  lead.followUps.push({
    followUpDate,
    timeSlot: data.timeSlot || null,
    notes: data.notes?.trim() || "",
    status: "pending",
    createdBy: telecallerId,
  });

  lead.status = "follow_up";
  lead.callStatus = "follow_up_required";

  lead.history.push({
    action: "Telecaller created follow-up",
    previousStatus,
    newStatus: "follow_up",
    remarks: data.notes?.trim() || "",
    performedBy: telecallerId,
    performedByType: "user",
  });

  await lead.save();

  return lead;
};

// Update telecaller follow-up.
export const updateTelecallerFollowUp = async (
  telecallerId,
  leadId,
  followUpId,
  data
) => {
  if (!mongoose.isValidObjectId(telecallerId)) {
    throw createError("Invalid telecaller ID.", 400);
  }

  if (
    !mongoose.isValidObjectId(leadId) ||
    !mongoose.isValidObjectId(followUpId)
  ) {
    throw createError("Invalid lead or follow-up ID.", 400);
  }

  const allowedStatuses = ["pending", "completed", "missed"];

  if (!data || !allowedStatuses.includes(data.status)) {
    throw createError("Invalid follow-up status.", 400);
  }

  const lead = await Lead.findOne({
    _id: leadId,
    assignedTelecaller: telecallerId,
    isActive: true,
  });

  if (!lead) {
    throw createError("Assigned lead not found.", 404);
  }

  const followUp = lead.followUps.id(followUpId);

  if (!followUp) {
    throw createError("Follow-up not found.", 404);
  }

  const previousStatus = lead.status;

  followUp.status = data.status;

  if (data.notes !== undefined) {
    if (
      typeof data.notes !== "string" ||
      data.notes.length > 1000
    ) {
      throw createError("Invalid follow-up notes.", 400);
    }

    followUp.notes = data.notes.trim();
  }

  lead.history.push({
    action: "Telecaller updated follow-up",
    previousStatus,
    newStatus: lead.status,
    remarks: followUp.notes || "",
    performedBy: telecallerId,
    performedByType: "user",
  });

  await lead.save();

  return lead;
};