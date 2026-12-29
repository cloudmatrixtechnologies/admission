
import mongoose from "mongoose";
import Lead from "./leadModel.mjs";
import User from "../users/userModel.mjs";
import Student from "../students/studentModel.mjs";
import College from "../colleges/collegeModel.mjs";

const createError = (message, statusCode = 400) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

const validateId = (id, fieldName = "ID") => {
  if (!id || !mongoose.Types.ObjectId.isValid(id)) {
    throw createError(`Invalid ${fieldName}`, 400);
  }
};

const validCallOutcomes = [
  "connected",
  "follow_up",
  "not_interested",
  "busy",
  "no_answer",
];

const validCallStatuses = [
  "not_called",
  "called",
  "connected",
  "not_connected",
  "interested",
  "not_interested",
  "follow_up_required",
];

const validLeadStatuses = [
  "new",
  "assigned",
  "contacted",
  "interested",
  "not_interested",
  "follow_up",
  "shared",
  "under_review",
  "accepted",
  "rejected",
  "re_requested",
  "converted",
  "closed",
];

const validFollowUpStatuses = [
  "pending",
  "completed",
  "missed",
];

const validTimeSlots = [
  "morning",
  "afternoon",
  "evening",
];

const adminRoles = [
  "collegeAdmin",
  "consultationAdmin",
];

// Resolve College Staff access.
const getCollegeStaffLeadAccess = async (userId) => {
  const staff = await User.findOne({
    _id: userId,
    role: "collegeStaff",
    status: "active",
  }).select("college permissions");

  if (!staff?.college) {
    throw createError(
      "College Staff account or College not found",
      403
    );
  }

  const college = await College.findOne({
    _id: staff.college,
    collegeAdmin: { $exists: true, $ne: null },
  }).select("_id collegeAdmin");

  if (!college) {
    throw createError("College not found", 404);
  }

  return {
    collegeId: college._id,
    collegeAdminId: college.collegeAdmin,
    permissions: staff.permissions || {},
  };
};

// Resolve Consultation Staff access and its Consultation Admin.
const getConsultationStaffLeadAccess = async (userId) => {
  const staff = await User.findOne({
    _id: userId,
    role: "consultationStaff",
    status: "active",
  }).select("createdBy permissions");

  if (!staff?.createdBy) {
    throw createError(
      "Consultation Staff account or Consultation Admin not found",
      403
    );
  }

  const consultationAdmin = await User.findOne({
    _id: staff.createdBy,
    role: "consultationAdmin",
    status: "active",
  }).select("_id");

  if (!consultationAdmin) {
    throw createError("Consultation Admin not found", 404);
  }

  return {
    consultationAdminId: consultationAdmin._id,
    permissions: staff.permissions || {},
  };
};

// Apply role-based student visibility.
const applyLeadStudentVisibility = (lead, role, permissions = {}) => {
  if (!lead) return lead;

  const isCollegeRole =
    role === "collegeAdmin" || role === "collegeStaff";

  const isConsultationStaff =
    role === "consultationStaff";

  const canViewStudent =
    lead.status === "accepted" &&
    (
      role === "collegeAdmin" ||
      (
        role === "collegeStaff" &&
        permissions.viewStudents === true
      ) ||
      (
        isConsultationStaff &&
        permissions.viewStudents === true
      )
    );

  if (
    (isCollegeRole || isConsultationStaff) &&
    !canViewStudent
  ) {
    lead.student = null;
  }

  return lead;
};

const applyLeadStudentVisibilityToList = (
  leads,
  role,
  permissions = {}
) =>
  leads.map((lead) =>
    applyLeadStudentVisibility(lead, role, permissions)
  );

const addHistory = (
  lead,
  action,
  previousStatus,
  newStatus,
  remarks,
  performedBy
) => {
  lead.history.push({
    action,
    previousStatus: previousStatus || "",
    newStatus: newStatus || "",
    remarks: remarks || "",
    performedBy,
  });
};

const getIndiaDateRange = (date = new Date()) => {
  const indiaDate = new Date(
    date.getTime() + 330 * 60 * 1000
  );

  const todayStart =
    Date.UTC(
      indiaDate.getUTCFullYear(),
      indiaDate.getUTCMonth(),
      indiaDate.getUTCDate()
    ) - 330 * 60 * 1000;

  return {
    todayStart: new Date(todayStart),
    tomorrowStart: new Date(
      todayStart + 24 * 60 * 60 * 1000
    ),
    yesterdayStart: new Date(
      todayStart - 24 * 60 * 60 * 1000
    ),
  };
};

const populateLead = (query) => {
  return query
    .populate({
      path: "student",
      select:
        "studentId fullName email studentMobile parentUser",
      populate: {
        path: "parentUser",
        select: "fullName mobileNumber",
      },
    })
    .populate(
      "interestedColleges",
      "collegeName category district state"
    )
    .populate("interestedCourses")
    .populate(
      "assignedTelecaller",
      "fullName mobileNumber"
    )
    .populate(
      "assignedAdmin",
      "fullName mobileNumber role"
    )
    .populate("assignedBy", "fullName role");
};

// Apply role-based access to lead queries.
const getRoleQuery = (userId, role, staffAccess = null) => {
  validateId(userId, "User ID");

  if (role === "superAdmin" || role === "managerAdmin") {
    return {};
  }

  if (role === "telecaller") {
    return {
      assignedTelecaller: userId,
    };
  }

  if (adminRoles.includes(role)) {
    return {
      assignedAdmin: userId,
      assignedAdminRole: role,
    };
  }

  if (role === "collegeStaff") {
    if (!staffAccess) {
      throw createError(
        "College Staff access could not be verified",
        403
      );
    }

    if (staffAccess.permissions.viewLeads !== true) {
      throw createError(
        "You do not have permission to view leads",
        403
      );
    }

    return {
      assignedAdmin: staffAccess.collegeAdminId,
      assignedAdminRole: "collegeAdmin",
      interestedColleges: staffAccess.collegeId,
    };
  }

  if (role === "consultationStaff") {
    if (!staffAccess) {
      throw createError(
        "Consultation Staff access could not be verified",
        403
      );
    }

    if (staffAccess.permissions.viewLeads !== true) {
      throw createError(
        "You do not have permission to view leads",
        403
      );
    }

    return {
      assignedAdmin: staffAccess.consultationAdminId,
      assignedAdminRole: "consultationAdmin",
    };
  }

  throw createError("Access denied", 403);
};

// Create a new lead with student ownership validation.
export const createLead = async (
  leadData,
  userId,
  role
) => {
  validateId(userId, "User ID");

  if (!leadData?.student) {
    throw createError("Student is required", 400);
  }

  validateId(leadData.student, "Student ID");

  let studentQuery = {
    _id: leadData.student,
  };

  if (role === "parent") {
    studentQuery.parentUser = userId;
  } else if (role === "student") {
    studentQuery.studentUser = userId;
  } else {
    throw createError(
      "Only parent or student can create a lead",
      403
    );
  }

  const student = await Student.findOne(studentQuery);

  if (!student) {
    throw createError(
      "Student not found or you do not have permission to create a lead for this student",
      404
    );
  }

  const lead = await Lead.create({
    student: leadData.student,
    interestedColleges:
      leadData.interestedColleges || [],
    interestedCourses:
      leadData.interestedCourses || [],
    source: leadData.source || "website",
    status: "new",
    callStatus: "not_called",
    createdBy: userId,
    isActive: true,
    history: [
      {
        action: "Lead created",
        previousStatus: "",
        newStatus: "new",
        remarks: leadData.remarks || "New lead created",
        performedBy: userId,
      },
    ],
  });

  return populateLead(
    Lead.findById(lead._id)
  );
};


// Get leads with role-based access, search and pagination.
export const getLeads = async (
  filters = {},
  userId,
  role
) => {
  const page = Number(filters.page) || 1;
  const limit = Number(filters.limit) || 10;

  if (
    !Number.isInteger(page) ||
    page < 1 ||
    !Number.isInteger(limit) ||
    limit < 1 ||
    limit > 100
  ) {
    throw createError("Invalid pagination values", 400);
  }

  const staffAccess =
    role === "collegeStaff"
      ? await getCollegeStaffLeadAccess(userId)
      : role === "consultationStaff"
        ? await getConsultationStaffLeadAccess(userId)
        : null;

  const roleQuery = getRoleQuery(
    userId,
    role,
    staffAccess
  );

  const query = {
    isActive: true,
    ...roleQuery,
  };

  if (filters.status) {
    if (!validLeadStatuses.includes(filters.status)) {
      throw createError("Invalid lead status", 400);
    }
    query.status = filters.status;
  }

  if (filters.source) {
    const validLeadSources = [
      "website",
      "wishlist",
      "direct",
      "telecaller",
      "other",
      "registration",
    ];

    if (!validLeadSources.includes(filters.source)) {
      throw createError("Invalid lead source", 400);
    }

    query.source = filters.source;
  }

  if (filters.interestedCollege) {
    validateId(filters.interestedCollege, "College ID");

    if (
      role === "collegeStaff" &&
      String(filters.interestedCollege) !==
        String(staffAccess.collegeId)
    ) {
      throw createError(
        "You cannot view leads from another college",
        403
      );
    }

    query.interestedColleges = filters.interestedCollege;
  }

  if (filters.assignedTelecaller) {
    validateId(filters.assignedTelecaller, "Telecaller ID");

    if (!["superAdmin", "managerAdmin"].includes(role)) {
      throw createError(
        "You cannot filter leads by another telecaller",
        403
      );
    }

    query.assignedTelecaller = filters.assignedTelecaller;
  }

  if (filters.assignedAdmin) {
    validateId(filters.assignedAdmin, "Admin ID");

    if (!["superAdmin", "managerAdmin"].includes(role)) {
      throw createError(
        "You cannot filter leads by another admin",
        403
      );
    }

    query.assignedAdmin = filters.assignedAdmin;
  }

  if (filters.assignedAdminRole) {
    if (!adminRoles.includes(filters.assignedAdminRole)) {
      throw createError("Invalid assigned admin role", 400);
    }

    query.assignedAdminRole = filters.assignedAdminRole;
  }

  // Search student details.
  if (filters.search?.trim()) {
    const search = filters.search.trim();

    if (search.length > 100) {
      throw createError("Search text is too long", 400);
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
    populateLead(
      Lead.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
    ).lean(),

    Lead.countDocuments(query),
  ]);

  const visibleLeads = applyLeadStudentVisibilityToList(
    leads,
    role,
    staffAccess?.permissions || {}
  );

  return {
    leads: visibleLeads,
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




// Get one lead with role-based access.
export const getLeadById = async (
  leadId,
  userId,
  role
) => {
  validateId(leadId, "Lead ID");

  const staffAccess =
    role === "collegeStaff"
      ? await getCollegeStaffLeadAccess(userId)
      : role === "consultationStaff"
        ? await getConsultationStaffLeadAccess(userId)
        : null;

  const roleQuery = getRoleQuery(
    userId,
    role,
    staffAccess
  );

  const lead = await populateLead(
    Lead.findOne({
      _id: leadId,
      isActive: true,
      ...roleQuery,
    })
  );

  if (!lead) {
    throw createError(
      "Lead not found or access denied",
      404
    );
  }

  return applyLeadStudentVisibility(
    lead,
    role,
    staffAccess?.permissions || {}
  );
};

// Assign a lead to a telecaller.
export const assignLeadToTelecaller = async (
  leadId,
  telecallerId,
  assignedBy
) => {
  validateId(leadId, "Lead ID");
  validateId(telecallerId, "Telecaller ID");
  validateId(assignedBy, "Assigned By User ID");

  const telecaller = await User.findOne({
    _id: telecallerId,
    role: "telecaller",
    status: "active",
  });

  if (!telecaller) {
    throw createError(
      "Active telecaller not found",
      404
    );
  }

  const lead = await Lead.findOne({
    _id: leadId,
    isActive: true,
  });

  if (!lead) {
    throw createError("Lead not found", 404);
  }

  const previousStatus = lead.status;
  const previousTelecaller = lead.assignedTelecaller;

  lead.assignedTelecaller = telecallerId;
  lead.assignedBy = assignedBy;
  lead.assignedAt = new Date();

  if (lead.status === "new") {
    lead.status = "assigned";
  }

  addHistory(
    lead,
    previousTelecaller
      ? "Lead reassigned to telecaller"
      : "Lead assigned to telecaller",
    previousStatus,
    lead.status,
    "Lead assigned to telecaller",
    assignedBy
  );

  await lead.save();

  return populateLead(
    Lead.findById(lead._id)
  );
};

// Share a lead with an admin.
export const shareLeadWithAdmin = async (
  leadId,
  adminId,
  adminRole,
  sharedBy
) => {
  validateId(leadId, "Lead ID");
  validateId(adminId, "Admin ID");
  validateId(sharedBy, "Shared By User ID");

  if (!adminRoles.includes(adminRole)) {
    throw createError("Invalid admin role", 400);
  }

  const admin = await User.findOne({
    _id: adminId,
    role: adminRole,
    status: "active",
  });

  if (!admin) {
    throw createError(
      "Active admin not found",
      404
    );
  }

  const lead = await Lead.findOne({
    _id: leadId,
    isActive: true,
  });

  if (!lead) {
    throw createError("Lead not found", 404);
  }

  const previousStatus = lead.status;

  lead.assignedAdmin = adminId;
  lead.assignedAdminRole = adminRole;
  lead.status = "shared";

  addHistory(
    lead,
    "Lead shared with admin",
    previousStatus,
    "shared",
    `Lead shared with ${adminRole}`,
    sharedBy
  );

  await lead.save();

  return populateLead(
    Lead.findById(lead._id)
  );
};

// Update telecaller call status.
export const updateLeadCallStatus = async (
  leadId,
  userId,
  callStatus,
  remarks = ""
) => {
  validateId(leadId, "Lead ID");
  validateId(userId, "User ID");

  if (!validCallStatuses.includes(callStatus)) {
    throw createError("Invalid call status", 400);
  }

  const lead = await Lead.findOne({
    _id: leadId,
    assignedTelecaller: userId,
    isActive: true,
  });

  if (!lead) {
    throw createError(
      "Assigned lead not found",
      404
    );
  }

  const previousStatus = lead.status;
  const previousCallStatus = lead.callStatus;

  lead.callStatus = callStatus;

  const statusMap = {
    connected: "contacted",
    interested: "interested",
    not_interested: "not_interested",
    follow_up_required: "follow_up",
  };

  if (statusMap[callStatus]) {
    lead.status = statusMap[callStatus];
  }

  addHistory(
    lead,
    "Call status updated",
    previousStatus,
    lead.status,
    remarks ||
      `Call status changed from ${previousCallStatus} to ${callStatus}`,
    userId
  );

  await lead.save();

  return populateLead(
    Lead.findById(lead._id)
  );
};

// Add a call log.
export const addLeadCallLog = async (
  leadId,
  userId,
  outcome,
  remarks = ""
) => {
  validateId(leadId, "Lead ID");
  validateId(userId, "User ID");

  if (!validCallOutcomes.includes(outcome)) {
    throw createError("Invalid call outcome", 400);
  }

  const lead = await Lead.findOne({
    _id: leadId,
    assignedTelecaller: userId,
    isActive: true,
  });

  if (!lead) {
    throw createError(
      "Assigned lead not found",
      404
    );
  }

  const previousStatus = lead.status;

  lead.callLogs.push({
    outcome,
    remarks: remarks || "",
    calledAt: new Date(),
    calledBy: userId,
  });

  const callStatusMap = {
    connected: "connected",
    follow_up: "follow_up_required",
    not_interested: "not_interested",
    busy: "not_connected",
    no_answer: "not_connected",
  };

  lead.callStatus = callStatusMap[outcome];

  const leadStatusMap = {
    connected: "contacted",
    follow_up: "follow_up",
    not_interested: "not_interested",
  };

  if (leadStatusMap[outcome]) {
    lead.status = leadStatusMap[outcome];
  }

  addHistory(
    lead,
    "Call log added",
    previousStatus,
    lead.status,
    remarks || `Call outcome: ${outcome}`,
    userId
  );

  await lead.save();

  return populateLead(
    Lead.findById(lead._id)
  );
};

// Add a follow-up with optional time slot.
export const addLeadFollowUp = async (
  leadId,
  userId,
  followUpData = {}
) => {
  validateId(leadId, "Lead ID");
  validateId(userId, "User ID");

  const {
    followUpDate,
    timeSlot,
    notes,
  } = followUpData;

  if (!followUpDate) {
    throw createError(
      "Follow-up date is required",
      400
    );
  }

  const parsedDate = new Date(followUpDate);

  if (Number.isNaN(parsedDate.getTime())) {
    throw createError(
      "Invalid follow-up date",
      400
    );
  }

  if (
    timeSlot &&
    !validTimeSlots.includes(timeSlot)
  ) {
    throw createError(
      "Invalid follow-up time slot",
      400
    );
  }

  const lead = await Lead.findOne({
    _id: leadId,
    assignedTelecaller: userId,
    isActive: true,
  });

  if (!lead) {
    throw createError(
      "Assigned lead not found",
      404
    );
  }

  const previousStatus = lead.status;

  lead.followUps.push({
    followUpDate: parsedDate,
    timeSlot: timeSlot || null,
    notes: notes || "",
    status: "pending",
    createdBy: userId,
  });

  lead.callStatus = "follow_up_required";
  lead.status = "follow_up";

  addHistory(
    lead,
    "Follow-up created",
    previousStatus,
    "follow_up",
    notes || "Follow-up scheduled",
    userId
  );

  await lead.save();

  return populateLead(
    Lead.findById(lead._id)
  );
};

// Update follow-up status.
export const updateLeadFollowUpStatus = async (
  leadId,
  userId,
  followUpId,
  status
) => {
  validateId(leadId, "Lead ID");
  validateId(userId, "User ID");
  validateId(followUpId, "Follow-up ID");

  if (!validFollowUpStatuses.includes(status)) {
    throw createError(
      "Invalid follow-up status",
      400
    );
  }

  const lead = await Lead.findOne({
    _id: leadId,
    assignedTelecaller: userId,
    isActive: true,
  });

  if (!lead) {
    throw createError(
      "Assigned lead not found",
      404
    );
  }

  const followUp = lead.followUps.id(followUpId);

  if (!followUp) {
    throw createError(
      "Follow-up not found",
      404
    );
  }

  followUp.status = status;

  addHistory(
    lead,
    "Follow-up status updated",
    lead.status,
    lead.status,
    `Follow-up marked as ${status}`,
    userId
  );

  await lead.save();

  return populateLead(
    Lead.findById(lead._id)
  );
};

// Review a lead. College and Consultation Admin/Staff can review.
export const reviewLead = async (
  leadId,
  userId,
  role,
  decision,
  remarks = ""
) => {
  validateId(leadId, "Lead ID");
  validateId(userId, "User ID");

  let reviewQuery;
  let staffPermissions = {};

  if (role === "collegeStaff") {
    const staffAccess = await getCollegeStaffLeadAccess(userId);
    staffPermissions = staffAccess.permissions || {};

    if (staffPermissions.updateLeads !== true) {
      throw createError(
        "You do not have permission to update leads",
        403
      );
    }

    reviewQuery = {
      assignedAdmin: staffAccess.collegeAdminId,
      assignedAdminRole: "collegeAdmin",
      interestedColleges: staffAccess.collegeId,
    };
  } else if (role === "collegeAdmin") {
    reviewQuery = {
      assignedAdmin: userId,
      assignedAdminRole: "collegeAdmin",
    };
  } else if (role === "consultationStaff") {
    const staffAccess =
      await getConsultationStaffLeadAccess(userId);

    staffPermissions = staffAccess.permissions || {};

    if (staffPermissions.updateLeads !== true) {
      throw createError(
        "You do not have permission to update leads",
        403
      );
    }

    reviewQuery = {
      assignedAdmin: staffAccess.consultationAdminId,
      assignedAdminRole: "consultationAdmin",
    };
  } else if (role === "consultationAdmin") {
    reviewQuery = {
      assignedAdmin: userId,
      assignedAdminRole: "consultationAdmin",
    };
  } else {
    throw createError(
      "You are not allowed to review leads",
      403
    );
  }

  const allowedDecisions = [
    "under_review",
    "accepted",
    "rejected",
    "re_requested",
    "converted",
    "closed",
  ];

  if (!allowedDecisions.includes(decision)) {
    throw createError("Invalid review decision", 400);
  }

  const lead = await Lead.findOne({
    _id: leadId,
    ...reviewQuery,
    isActive: true,
  });

  if (!lead) {
    throw createError("Assigned lead not found", 404);
  }

  const previousStatus = lead.status;

  lead.status = decision;
  lead.reviewRemarks = remarks || "";

  addHistory(
    lead,
    "Lead reviewed",
    previousStatus,
    decision,
    remarks || `Lead status changed to ${decision}`,
    userId
  );

  await lead.save();

  const populatedLead = await populateLead(
    Lead.findById(lead._id)
  );

  return applyLeadStudentVisibility(
    populatedLead,
    role,
    staffPermissions
  );
};

// Get only this telecaller's call history,
// including calls made before lead reassignment.
export const getTelecallerCallHistory = async (
  userId,
  filters = {}
) => {
  validateId(userId, "User ID");

  if (
    filters.outcome &&
    !validCallOutcomes.includes(filters.outcome)
  ) {
    throw createError(
      "Invalid call outcome filter",
      400
    );
  }

  const allowedTimelines = [
    "today",
    "yesterday",
    "older",
  ];

  if (
    filters.timeline &&
    !allowedTimelines.includes(filters.timeline)
  ) {
    throw createError(
      "Invalid timeline filter",
      400
    );
  }

  const {
    todayStart,
    tomorrowStart,
    yesterdayStart,
  } = getIndiaDateRange();

  const leads = await Lead.find({
    isActive: true,
    "callLogs.calledBy": userId,
  })
    .populate({
      path: "student",
      select:
        "studentId fullName email studentMobile parentUser",
      populate: {
        path: "parentUser",
        select: "fullName mobileNumber",
      },
    })
    .lean();

  let callHistory = leads.flatMap((lead) =>
    (lead.callLogs || [])
      .filter(
        (callLog) =>
          String(callLog.calledBy) === String(userId)
      )
      .map((callLog) => ({
        _id: callLog._id,
        leadId: lead._id,
        student: lead.student
          ? {
              ...lead.student,
              parent: lead.student.parentUser || null,
            }
          : null,
        outcome: callLog.outcome,
        remarks: callLog.remarks,
        calledAt: callLog.calledAt,
        calledBy: callLog.calledBy,
      }))
  );

  const counts = {
    totalCalls: callHistory.length,
    connectedCalls: 0,
    followUpCalls: 0,
    notInterestedCalls: 0,
    busyCalls: 0,
    noAnswerCalls: 0,
  };

  for (const call of callHistory) {
    if (call.outcome === "connected") {
      counts.connectedCalls += 1;
    } else if (call.outcome === "follow_up") {
      counts.followUpCalls += 1;
    } else if (call.outcome === "not_interested") {
      counts.notInterestedCalls += 1;
    } else if (call.outcome === "busy") {
      counts.busyCalls += 1;
    } else if (call.outcome === "no_answer") {
      counts.noAnswerCalls += 1;
    }
  }

  if (filters.outcome) {
    callHistory = callHistory.filter(
      (call) => call.outcome === filters.outcome
    );
  }

  if (filters.timeline === "today") {
    callHistory = callHistory.filter((call) => {
      const callTime = new Date(call.calledAt);

      return (
        callTime >= todayStart &&
        callTime < tomorrowStart
      );
    });
  } else if (filters.timeline === "yesterday") {
    callHistory = callHistory.filter((call) => {
      const callTime = new Date(call.calledAt);

      return (
        callTime >= yesterdayStart &&
        callTime < todayStart
      );
    });
  } else if (filters.timeline === "older") {
    callHistory = callHistory.filter(
      (call) =>
        new Date(call.calledAt) < yesterdayStart
    );
  }

  callHistory.sort(
    (firstCall, secondCall) =>
      new Date(secondCall.calledAt).getTime() -
      new Date(firstCall.calledAt).getTime()
  );

  return {
    counts,
    count: callHistory.length,
    data: callHistory,
  };
};
