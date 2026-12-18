
import mongoose from "mongoose";

import Application from "./applicationModel.mjs";
import Student from "../students/studentModel.mjs";
import College from "../colleges/collegeModel.mjs";
import Course from "../courses/courseModel.mjs";

const createServiceError = (message, statusCode = 400) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

const validateObjectId = (id, label = "ID") => {
  if (!mongoose.isValidObjectId(id)) {
    throw createServiceError(`Invalid ${label}.`, 400);
  }
};

// Find student profile belonging to logged-in parent/student.
const getOwnedStudent = async (user) => {
  const query = {};

  if (user.role === "parent") {
    query.parentUser = user.id;
  } else if (user.role === "student") {
    query.studentUser = user.id;
  } else {
    throw createServiceError(
      "You are not allowed to access student applications.",
      403
    );
  }

  const student = await Student.findOne(query);

  if (!student) {
    throw createServiceError("Student profile not found.", 404);
  }

  return student;
};

// Create Application.
export const createApplication = async (applicationData, user) => {
  const { college, course } = applicationData;

  validateObjectId(college, "college ID");
  validateObjectId(course, "course ID");

  let student;

  if (["parent", "student"].includes(user.role)) {
    student = await getOwnedStudent(user);
  } else if (["telecaller", "superAdmin"].includes(user.role)) {
    validateObjectId(applicationData.student, "student ID");

    student = await Student.findById(applicationData.student);

    if (!student) {
      throw createServiceError("Student not found.", 404);
    }
  } else {
    throw createServiceError(
      "You are not allowed to create applications.",
      403
    );
  }

  const [collegeExists, courseExists] = await Promise.all([
    College.findById(college),
    Course.findById(course),
  ]);

  if (
    !collegeExists ||
    collegeExists.status !== "active" ||
    collegeExists.approvalStatus !== "approved" ||
    collegeExists.visibility !== "published"
  ) {
    throw createServiceError(
      "College not found or unavailable.",
      404
    );
  }

  if (!courseExists || courseExists.status !== "active") {
    throw createServiceError(
      "Course not found or inactive.",
      404
    );
  }

  const courseOffered = collegeExists.coursesOffered.some(
    (item) =>
      item.course.toString() === course.toString() &&
      item.status === "active"
  );

  if (!courseOffered) {
    throw createServiceError(
      "Selected course is not offered by this college.",
      400
    );
  }

  const existingApplication = await Application.findOne({
    student: student._id,
    college,
    course,
  });

  if (existingApplication) {
    throw createServiceError(
      "Application already exists for this course and college.",
      409
    );
  }

  return Application.create({
    student: student._id,
    college,
    course,
    createdBy: user.id,
    createdByRole: user.role,
    applicationStatus: "pending",
  });
};

// Get All Applications - Super Admin only.
export const getAllApplications = async (filters = {}) => {
  const query = {};

  if (filters.applicationStatus) {
    query.applicationStatus = filters.applicationStatus;
  }

  if (filters.college) {
    validateObjectId(filters.college, "college ID");
    query.college = filters.college;
  }

  return Application.find(query)
    .populate("student", "studentId fullName email")
    .populate("college", "collegeName district state")
    .populate("course", "courseName courseCode category")
    .populate("createdBy", "fullName mobileNumber role")
    .sort({ createdAt: -1 });
};

// Get applications belonging to logged-in Parent/Student.
export const getMyApplications = async (user) => {
  const student = await getOwnedStudent(user);

  return Application.find({
    student: student._id,
  })
    .populate("student", "studentId fullName email")
    .populate("college", "collegeName district state")
    .populate("course", "courseName courseCode category")
    .sort({ createdAt: -1 });
};

// Get Application by ID with ownership verification.
export const getApplicationById = async (applicationId, user) => {
  validateObjectId(applicationId, "application ID");

  const application = await Application.findById(applicationId);

  if (!application) {
    throw createServiceError("Application not found.", 404);
  }

  if (["parent", "student"].includes(user.role)) {
    const student = await getOwnedStudent(user);

    if (application.student.toString() !== student._id.toString()) {
      throw createServiceError("You are not authorized.", 403);
    }
  } else if (user.role === "collegeAdmin") {
    const collegeExists = await College.exists({
      _id: application.college,
      collegeAdmin: user.id,
    });

    if (!collegeExists) {
      throw createServiceError("You are not authorized.", 403);
    }
  } else if (user.role === "collegeStaff") {
    const collegeExists = await College.exists({
      _id: application.college,
      collegeAdmin: user.id,
    });

    if (!collegeExists) {
      throw createServiceError("You are not authorized.", 403);
    }
  } else if (
    !["telecaller", "superAdmin"].includes(user.role)
  ) {
    throw createServiceError("You are not authorized.", 403);
  }

  return Application.findById(applicationId)
    .populate("student", "studentId fullName email")
    .populate("college", "collegeName district state")
    .populate("course", "courseName courseCode category")
    .populate("createdBy", "fullName mobileNumber role")
    .populate("statusUpdatedBy", "fullName mobileNumber role");
};

// Update Application Status.
export const updateApplicationStatus = async (
  applicationId,
  statusData,
  user
) => {
  validateObjectId(applicationId, "application ID");

  const allowedStatuses = [
    "pending",
    "under_review",
    "approved",
    "rejected",
    "cancelled",
  ];

  if (!allowedStatuses.includes(statusData.applicationStatus)) {
    throw createServiceError("Invalid application status.", 400);
  }

  if (
    statusData.remarks !== undefined &&
    (typeof statusData.remarks !== "string" ||
      statusData.remarks.length > 1000)
  ) {
    throw createServiceError("Invalid remarks.", 400);
  }

  const application = await Application.findById(applicationId);

  if (!application) {
    throw createServiceError("Application not found.", 404);
  }

  if (user.role === "collegeAdmin") {
    const collegeExists = await College.exists({
      _id: application.college,
      collegeAdmin: user.id,
    });

    if (!collegeExists) {
      throw createServiceError("You are not authorized.", 403);
    }
  } else if (user.role !== "superAdmin") {
    throw createServiceError(
      "You are not allowed to update application status.",
      403
    );
  }

  application.applicationStatus = statusData.applicationStatus;
  application.remarks = statusData.remarks ?? "";
  application.statusUpdatedBy = user.id;
  application.statusUpdatedAt = new Date();

  await application.save();

  return application;
};

// Get Applications belonging to a College Admin.
export const getCollegeApplications = async (collegeId, user) => {
  validateObjectId(collegeId, "college ID");

  if (user.role === "collegeAdmin") {
    const ownedCollege = await College.exists({
      _id: collegeId,
      collegeAdmin: user.id,
    });

    if (!ownedCollege) {
      throw createServiceError("You are not authorized.", 403);
    }
  } else if (user.role !== "superAdmin") {
    throw createServiceError("You are not authorized.", 403);
  }

  return Application.find({
    college: collegeId,
  })
    .populate("student", "studentId fullName email")
    .populate("college", "collegeName")
    .populate("course", "courseName courseCode")
    .sort({ createdAt: -1 });
};
