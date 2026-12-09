
import mongoose from "mongoose";
import Pricing from "./pricingModel.mjs";
import College from "../colleges/collegeModel.mjs";
import Course from "../courses/courseModel.mjs";

const allowedPricingFields = [
  "academicYear",
  "tuitionFee",
  "hostelFee",
  "otherFees",
  "status",
];

const createError = (message, statusCode) => {
  return Object.assign(new Error(message), { statusCode });
};

const validateObjectId = (id, fieldName) => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw createError(`Invalid ${fieldName} ID`, 400);
  }
};

const validateFee = (value, fieldName) => {
  const fee = Number(value);

  if (!Number.isFinite(fee) || fee < 0) {
    throw createError(`${fieldName} must be a valid non-negative number`, 400);
  }

  return fee;
};

const calculateTotalFee = (data) => {
  return (
    data.tuitionFee +
    data.hostelFee +
    data.otherFees
  );
};

export const createPricing = async (pricingData, userId) => {
  const {
    college,
    course,
    academicYear,
  } = pricingData;

  validateObjectId(college, "College");
  validateObjectId(course, "Course");

  if (!userId) {
    throw createError("User ID is required", 401);
  }

  if (
    typeof academicYear !== "string" ||
    !academicYear.trim()
  ) {
    throw createError("Academic year is required", 400);
  }

  const tuitionFee = validateFee(
    pricingData.tuitionFee,
    "Tuition fee"
  );

  const hostelFee = validateFee(
    pricingData.hostelFee ?? 0,
    "Hostel fee"
  );

  const otherFees = validateFee(
    pricingData.otherFees ?? 0,
    "Other fees"
  );

  const collegeData = await College.findOne({
    _id: college,
    collegeAdmin: userId,
    approvalStatus: "approved",
    visibility: "published",
    status: "active",
  });

  if (!collegeData) {
    throw createError(
      "Approved college not found or access denied",
      403
    );
  }

  const courseData = await Course.findOne({
    _id: course,
    category: collegeData.category,
    status: "active",
  });

  if (!courseData) {
    throw createError(
      "Invalid or inactive course for this college category",
      400
    );
  }

  try {
    const pricing = await Pricing.create({
      college,
      course,
      academicYear: academicYear.trim(),
      tuitionFee,
      hostelFee,
      otherFees,
      totalFee: calculateTotalFee({
        tuitionFee,
        hostelFee,
        otherFees,
      }),
      createdBy: userId,
    });

    return pricing;
  } catch (error) {
    if (error.code === 11000) {
      throw createError(
        "Pricing already exists for this college, course and academic year",
        409
      );
    }

    throw error;
  }
};

export const getCollegePricing = async (
  collegeId,
  filters = {}
) => {
  validateObjectId(collegeId, "College");

  const college = await College.findOne({
    _id: collegeId,
    approvalStatus: "approved",
    status: "active",
    visibility: "published",
  });

  if (!college) {
    return null;
  }

  const searchFilters = {
    college: collegeId,
    status: "active",
  };

  if (filters.course) {
    validateObjectId(filters.course, "Course");
    searchFilters.course = filters.course;
  }

  if (filters.academicYear) {
    searchFilters.academicYear = filters.academicYear;
  }

  return Pricing.find(searchFilters)
    .populate(
      "course",
      "courseName courseCode category duration"
    )
    .select("-createdBy")
    .sort({ academicYear: -1 })
    .lean();
};

export const getMyPricing = async (userId) => {
  const colleges = await College.find({
    collegeAdmin: userId,
  }).select("_id");

  const collegeIds = colleges.map(
    (college) => college._id
  );

  return Pricing.find({
    college: { $in: collegeIds },
  })
    .populate("college", "collegeName")
    .populate("course", "courseName courseCode")
    .sort({ createdAt: -1 })
    .lean();
};

export const updatePricing = async (
  pricingId,
  userId,
  updateData
) => {
  validateObjectId(pricingId, "Pricing");

  const pricing = await Pricing.findOne({
    _id: pricingId,
  }).populate("college", "collegeAdmin");

  if (
    !pricing ||
    !pricing.college ||
    String(pricing.college.collegeAdmin) !== String(userId)
  ) {
    return null;
  }

  const safeUpdateData = {};

  for (const field of allowedPricingFields) {
    if (Object.prototype.hasOwnProperty.call(updateData, field)) {
      safeUpdateData[field] = updateData[field];
    }
  }

  if (Object.keys(safeUpdateData).length === 0) {
    throw createError("No valid pricing fields provided", 400);
  }

  if (
    Object.prototype.hasOwnProperty.call(
      safeUpdateData,
      "academicYear"
    )
  ) {
    if (
      typeof safeUpdateData.academicYear !== "string" ||
      !safeUpdateData.academicYear.trim()
    ) {
      throw createError("Academic year is required", 400);
    }

    safeUpdateData.academicYear =
      safeUpdateData.academicYear.trim();
  }

  for (const field of [
    "tuitionFee",
    "hostelFee",
    "otherFees",
  ]) {
    if (Object.prototype.hasOwnProperty.call(safeUpdateData, field)) {
      safeUpdateData[field] = validateFee(
        safeUpdateData[field],
        field
      );
    }
  }

  if (
    safeUpdateData.status &&
    !["active", "inactive"].includes(safeUpdateData.status)
  ) {
    throw createError("Invalid pricing status", 400);
  }

  if (
    Object.prototype.hasOwnProperty.call(safeUpdateData, "tuitionFee") ||
    Object.prototype.hasOwnProperty.call(safeUpdateData, "hostelFee") ||
    Object.prototype.hasOwnProperty.call(safeUpdateData, "otherFees")
  ) {
    pricing.tuitionFee =
      safeUpdateData.tuitionFee ?? pricing.tuitionFee;

    pricing.hostelFee =
      safeUpdateData.hostelFee ?? pricing.hostelFee;

    pricing.otherFees =
      safeUpdateData.otherFees ?? pricing.otherFees;

    pricing.totalFee = calculateTotalFee({
      tuitionFee: pricing.tuitionFee,
      hostelFee: pricing.hostelFee,
      otherFees: pricing.otherFees,
    });
  }

  for (const [field, value] of Object.entries(safeUpdateData)) {
    pricing[field] = value;
  }

  await pricing.save();

  return pricing;
};

export const deletePricing = async (
  pricingId,
  userId
) => {
  validateObjectId(pricingId, "Pricing");

  const pricing = await Pricing.findOne({
    _id: pricingId,
  }).populate("college", "collegeAdmin");

  if (
    !pricing ||
    !pricing.college ||
    String(pricing.college.collegeAdmin) !== String(userId)
  ) {
    return null;
  }

  pricing.status = "inactive";

  await pricing.save();

  return pricing;
};
