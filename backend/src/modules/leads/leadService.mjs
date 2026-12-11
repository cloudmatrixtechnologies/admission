
import mongoose from "mongoose";

import Lead from "./leadModel.mjs";
import Student from "../students/studentModel.mjs";
import User from "../users/userModel.mjs";
import College from "../colleges/collegeModel.mjs";
import Course from "../courses/courseModel.mjs";

const createError = (message, statusCode) =>
  Object.assign(new Error(message), { statusCode });

const validateId = (id, fieldName = "ID") => {
  if (!mongoose.isValidObjectId(id)) {
    throw createError(`Invalid ${fieldName}`, 400);
  }
};

const validateIds = (ids, fieldName = "IDs") => {
  if (
    !Array.isArray(ids) ||
    ids.length === 0 ||
    ids.some((id) => !mongoose.isValidObjectId(id)) ||
    new Set(ids.map((id) => String(id))).size !== ids.length
  ) {
    throw createError(`Invalid ${fieldName}`, 400);
  }
};

const validateRole = (role) => {
  const allowedRoles = [
    "superAdmin",
    "managerAdmin",
    "telecaller",
    "collegeAdmin",
    "consultationAdmin",
  ];

  if (!allowedRoles.includes(role)) {
    throw createError("Unauthorized role", 403);
  }
};

const leadPopulate = [
  { path: "student" },
  { path: "interestedColleges" },
  { path: "interestedCourses" },
  { path: "assignedTelecaller", select: "fullName mobileNumber" },
  { path: "assignedAdmin", select: "fullName mobileNumber" },
  { path: "followUps.createdBy", select: "fullName" },
];

export const createLead = async (leadData, userId) => {
  validateId(userId, "User ID");

  const {
    studentId,
    interestedColleges,
    interestedCourses,
  } = leadData;

  validateId(studentId, "Student ID");
  validateIds(interestedColleges, "College IDs");
  validateIds(interestedCourses, "Course IDs");

  const student = await Student.findOne({
    _id: studentId,
    $or: [
      { parentUser: userId },
      { studentUser: userId },
    ],
    status: "active",
  });

  if (!student) {
    return null;
  }

  const colleges = await College.find({
    _id: { $in: interestedColleges },
    status: "active",
    visibility: "published",
    approvalStatus: "approved",
  });

  if (colleges.length !== interestedColleges.length) {
    throw createError(
      "One or more colleges are unavailable or not approved",
      400
    );
  }

  const categories = [
    ...new Set(colleges.map((college) => college.category)),
  ];

  const courses = await Course.find({
    _id: { $in: interestedCourses },
    category: { $in: categories },
    status: "active",
  });

  if (courses.length !== interestedCourses.length) {
    throw createError("Invalid interested courses", 400);
  }

  const existingLead = await Lead.findOne({
    student: studentId,
    interestedColleges: { $in: interestedColleges },
    isActive: true,
    status: { $nin: ["closed", "converted"] },
  });

  if (existingLead) {
    throw createError(
      "An active lead already exists for one or more selected colleges",
      409
    );
  }

  return Lead.create({
    student: studentId,
    interestedColleges,
    interestedCourses,
    createdBy: userId,
    history: [
      {
        action: "lead_created",
        newStatus: "new",
        performedBy: userId,
      },
    ],
  });
};

export const getLeads = async (filters = {}, userId, role) => {
  validateId(userId, "User ID");
  validateRole(role);

  const searchFilters = {
    isActive: true,
  };

  if (["superAdmin", "managerAdmin"].includes(role)) {
    // These roles can view all active leads.
  } else if (role === "telecaller") {
    searchFilters.assignedTelecaller = userId;
  } else {
    searchFilters.assignedAdmin = userId;
    searchFilters.assignedAdminRole = role;
  }

  if (filters.status) {
    searchFilters.status = filters.status;
  }

  if (filters.interestedCollege) {
    validateId(filters.interestedCollege, "College ID");
    searchFilters.interestedColleges = filters.interestedCollege;
  }

  if (
    filters.assignedTelecaller &&
    ["superAdmin", "managerAdmin"].includes(role)
  ) {
    validateId(filters.assignedTelecaller, "Telecaller ID");
    searchFilters.assignedTelecaller = filters.assignedTelecaller;
  }

  if (
    filters.assignedAdmin &&
    ["superAdmin", "managerAdmin"].includes(role)
  ) {
    validateId(filters.assignedAdmin, "Admin ID");
    searchFilters.assignedAdmin = filters.assignedAdmin;
  }

  if (
    filters.assignedAdminRole &&
    ["superAdmin", "managerAdmin"].includes(role)
  ) {
    const allowedAdminRoles = [
      "collegeAdmin",
      "consultationAdmin",
    ];

    if (!allowedAdminRoles.includes(filters.assignedAdminRole)) {
      throw createError("Invalid admin role", 400);
    }

    searchFilters.assignedAdminRole = filters.assignedAdminRole;
  }

  return Lead.find(searchFilters)
    .populate(leadPopulate)
    .sort({ createdAt: -1 })
    .lean();
};

export const getLeadById = async (leadId, userId, role) => {
  validateId(leadId, "Lead ID");
  validateId(userId, "User ID");
  validateRole(role);

  const lead = await Lead.findOne({
    _id: leadId,
    isActive: true,
  })
    .populate(leadPopulate)
    .lean();

  if (!lead) {
    return null;
  }

  const isAuthorized =
    ["superAdmin", "managerAdmin"].includes(role) ||
    (
      role === "telecaller" &&
      String(lead.assignedTelecaller?._id) === String(userId)
    ) ||
    (
      ["collegeAdmin", "consultationAdmin"].includes(role) &&
      String(lead.assignedAdmin?._id) === String(userId) &&
      lead.assignedAdminRole === role
    );

  if (!isAuthorized) {
    return null;
  }

  return lead;
};

export const assignLeadToTelecaller = async (
  leadId,
  telecallerId,
  managerId
) => {
  validateId(leadId, "Lead ID");
  validateId(telecallerId, "Telecaller ID");
  validateId(managerId, "Manager ID");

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
    return null;
  }

  const lead = await Lead.findOne({
    _id: leadId,
    isActive: true,
  });

  if (!lead) {
    return null;
  }

  const previousStatus = lead.status;

  lead.assignedTelecaller = telecallerId;
  lead.assignedBy = managerId;
  lead.assignedAt = new Date();
  lead.status = "assigned";

  lead.history.push({
    action: "assigned_to_telecaller",
    previousStatus,
    newStatus: "assigned",
    performedBy: managerId,
  });

  await lead.save();

  return lead;
};

export const shareLeadWithAdmin = async (
  leadId,
  adminId,
  adminRole,
  managerId
) => {
  validateId(leadId, "Lead ID");
  validateId(adminId, "Admin ID");
  validateId(managerId, "Manager ID");

  if (!["collegeAdmin", "consultationAdmin"].includes(adminRole)) {
    throw createError("Invalid admin role", 400);
  }

  const manager = await User.findOne({
    _id: managerId,
    role: "managerAdmin",
    status: "active",
  });

  if (!manager) {
    throw createError("Active Manager Admin not found", 403);
  }

  const admin = await User.findOne({
    _id: adminId,
    role: adminRole,
    status: "active",
  });

  if (!admin) {
    return null;
  }

  const lead = await Lead.findOne({
    _id: leadId,
    isActive: true,
  });

  if (!lead) {
    return null;
  }

  if (adminRole === "collegeAdmin") {
    const collegeAccess = await College.findOne({
      _id: { $in: lead.interestedColleges },
      collegeAdmin: adminId,
      status: "active",
      visibility: "published",
      approvalStatus: "approved",
    });

    if (!collegeAccess) {
      throw createError(
        "This college admin does not manage any selected college",
        403
      );
    }
  }

  const previousStatus = lead.status;

  lead.assignedAdmin = adminId;
  lead.assignedAdminRole = adminRole;
  lead.assignedBy = managerId;
  lead.assignedAt = new Date();
  lead.status = "shared";

  lead.history.push({
    action: "shared_with_admin",
    previousStatus,
    newStatus: "shared",
    performedBy: managerId,
  });

  await lead.save();

  return lead;
};

export const updateLeadCallStatus = async (
  leadId,
  userId,
  callStatus,
  remarks
) => {
  validateId(leadId, "Lead ID");
  validateId(userId, "User ID");

  const allowedCallStatuses = [
    "not_called",
    "called",
    "connected",
    "not_connected",
    "interested",
    "not_interested",
    "follow_up_required",
  ];

  if (!allowedCallStatuses.includes(callStatus)) {
    throw createError("Invalid call status", 400);
  }

  const lead = await Lead.findOne({
    _id: leadId,
    assignedTelecaller: userId,
    isActive: true,
  });

  if (!lead) {
    return null;
  }

  const previousStatus = lead.status;

  lead.callStatus = callStatus;

  const statusMapping = {
    interested: "interested",
    not_interested: "not_interested",
    follow_up_required: "follow_up",
    connected: "contacted",
  };

  if (statusMapping[callStatus]) {
    lead.status = statusMapping[callStatus];
  }

  lead.history.push({
    action: "call_status_updated",
    previousStatus,
    newStatus: lead.status,
    remarks,
    performedBy: userId,
  });

  await lead.save();

  return lead;
};

// Add an individual call attempt to the lead.
export const addLeadCallLog = async (
  leadId,
  userId,
  outcome,
  remarks = ""
) => {
  validateId(leadId, "Lead ID");
  validateId(userId, "User ID");

  const allowedOutcomes = [
    "connected",
    "follow_up",
    "not_interested",
    "busy",
    "no_answer",
  ];

  if (!allowedOutcomes.includes(outcome)) {
    throw createError("Invalid call outcome", 400);
  }

  const lead = await Lead.findOne({
    _id: leadId,
    assignedTelecaller: userId,
    isActive: true,
  });

  if (!lead) {
    return null;
  }

  lead.callLogs.push({
    outcome,
    remarks,
    calledAt: new Date(),
    calledBy: userId,
  });

  const callStatusMapping = {
    connected: "connected",
    follow_up: "follow_up_required",
    not_interested: "not_interested",
    busy: "not_connected",
    no_answer: "not_connected",
  };

  lead.callStatus = callStatusMapping[outcome];

  const leadStatusMapping = {
    connected: "contacted",
    follow_up: "follow_up",
    not_interested: "not_interested",
  };

  if (leadStatusMapping[outcome]) {
    lead.status = leadStatusMapping[outcome];
  }

  lead.history.push({
    action: "call_log_added",
    newStatus: lead.status,
    remarks,
    performedBy: userId,
  });

  await lead.save();

  return lead;
};

export const addLeadFollowUp = async (
  leadId,
  userId,
  followUpData
) => {
  validateId(leadId, "Lead ID");
  validateId(userId, "User ID");

  const followUpDate = new Date(followUpData.followUpDate);

  if (
    !followUpData.followUpDate ||
    Number.isNaN(followUpDate.getTime()) ||
    followUpDate < new Date()
  ) {
    throw createError("Invalid follow-up date", 400);
  }

  const lead = await Lead.findOne({
    _id: leadId,
    assignedTelecaller: userId,
    isActive: true,
  });

  if (!lead) {
    return null;
  }

  const previousStatus = lead.status;

  lead.followUps.push({
    followUpDate,
    notes: followUpData.notes,
    createdBy: userId,
  });

  lead.status = "follow_up";

  lead.history.push({
    action: "follow_up_added",
    previousStatus,
    newStatus: "follow_up",
    performedBy: userId,
  });

  await lead.save();

  return lead;
};

export const reviewLead = async (
  leadId,
  adminId,
  adminRole,
  decision,
  remarks
) => {
  validateId(leadId, "Lead ID");
  validateId(adminId, "Admin ID");

  if (!["collegeAdmin", "consultationAdmin"].includes(adminRole)) {
    throw createError("Invalid admin role", 400);
  }

  if (!["accepted", "rejected", "re_requested"].includes(decision)) {
    throw createError("Invalid review decision", 400);
  }

  const lead = await Lead.findOne({
    _id: leadId,
    assignedAdmin: adminId,
    assignedAdminRole: adminRole,
    isActive: true,
  });

  if (!lead) {
    return null;
  }

  const previousStatus = lead.status;

  lead.status = decision;
  lead.reviewRemarks = remarks || "";

  lead.history.push({
    action: "lead_reviewed",
    previousStatus,
    newStatus: decision,
    remarks,
    performedBy: adminId,
  });

  await lead.save();

  return lead;
};
