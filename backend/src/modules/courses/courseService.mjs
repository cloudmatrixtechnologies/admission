
import mongoose from "mongoose";
import Course from "./courseModel.mjs";

const allowedCourseFields = [
  "courseName",
  "courseCode",
  "category",
  "description",
  "duration",
  "status",
];

const getSafeCourseData = (courseData = {}) => {
  const safeData = {};

  for (const field of allowedCourseFields) {
    if (Object.prototype.hasOwnProperty.call(courseData, field)) {
      safeData[field] = courseData[field];
    }
  }

  return safeData;
};

const validateCourseId = (courseId) => {
  if (!mongoose.Types.ObjectId.isValid(courseId)) {
    throw new Error("Invalid course ID");
  }
};

export const createCourse = async (courseData, userId) => {
  if (!userId) {
    throw new Error("User ID is required");
  }

  const safeData = getSafeCourseData(courseData);

  if (!safeData.courseName || !safeData.category) {
    throw new Error("Course name and category are required");
  }

  const course = await Course.create({
    ...safeData,
    createdBy: userId,
  });

  return course;
};

export const getActiveCourses = async (filters = {}) => {
  const searchFilters = {
    status: "active",
  };

  if (filters.category) {
    searchFilters.category = filters.category;
  }

  return Course.find(searchFilters)
    .select("-createdBy")
    .sort({ courseName: 1 })
    .lean();
};

export const getCourseById = async (courseId) => {
  validateCourseId(courseId);

  const course = await Course.findOne({
    _id: courseId,
    status: "active",
  })
    .select("-createdBy")
    .lean();

  if (!course) {
    throw new Error("Course not found");
  }

  return course;
};

export const getAllCourses = async (filters = {}) => {
  const searchFilters = {};

  if (filters.category) {
    searchFilters.category = filters.category;
  }

  if (filters.status) {
    searchFilters.status = filters.status;
  }

  return Course.find(searchFilters)
    .sort({ createdAt: -1 })
    .lean();
};

export const updateCourse = async (courseId, updateData) => {
  validateCourseId(courseId);

  const safeUpdateData = getSafeCourseData(updateData);

  if (Object.keys(safeUpdateData).length === 0) {
    throw new Error("No valid course fields provided");
  }

  const course = await Course.findByIdAndUpdate(
    courseId,
    {
      $set: safeUpdateData,
    },
    {
      returnDocument: "after",
      runValidators: true,
    }
  );

  if (!course) {
    throw new Error("Course not found");
  }

  return course;
};

export const deleteCourse = async (courseId) => {
  validateCourseId(courseId);

  const course = await Course.findByIdAndUpdate(
    courseId,
    {
      $set: {
        status: "inactive",
      },
    },
    {
      returnDocument: "after",
      runValidators: true,
    }
  );

  if (!course) {
    throw new Error("Course not found");
  }

  return course;
};
