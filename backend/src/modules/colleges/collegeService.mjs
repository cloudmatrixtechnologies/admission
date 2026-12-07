

import mongoose from "mongoose";
import College from "./collegeModel.mjs";

const allowedCollegeFields = [
  "collegeName",
  "category",
  "description",
  "address",
  "district",
  "state",
  "pincode",
  "contactPerson",
  "mobileNumber",
  "email",
  "website",
  "establishedYear",
  "affiliation",
  "placementRecords",
  "thumbnailImage",
  "coverImage",
  "galleryImages",
];

export const createCollege = async (collegeData, userId) => {
  const college = await College.create({
    ...collegeData,
    collegeAdmin: userId,
    createdBy: userId,
    approvalStatus: "pending",
    approvedBy: null,
    approvedAt: null,
    rejectionReason: null,
    submittedAt: new Date(),
    status: "active",
    visibility: "draft",
  });

  return college;
};

export const getPublishedColleges = async (filters = {}) => {
  const query = {
    approvalStatus: "approved",
    visibility: "published",
    status: "active",
  };

  if (filters.category) {
    query.category = filters.category;
  }

  if (filters.district) {
    query.district = filters.district;
  }

  return College.find(query)
    .select("-createdBy -collegeAdmin -approvedBy")
    .sort({ createdAt: -1 });
};

export const getCollegeById = async (collegeId) => {
  if (!mongoose.Types.ObjectId.isValid(collegeId)) {
    throw new Error("Invalid college ID");
  }

  const college = await College.findOne({
    _id: collegeId,
    approvalStatus: "approved",
    visibility: "published",
    status: "active",
  }).select("-createdBy -collegeAdmin -approvedBy");

  if (!college) {
    throw new Error("College not found");
  }

  return college;
};

export const getMyColleges = async (userId) => {
  return College.find({
    collegeAdmin: userId,
  }).sort({ createdAt: -1 });
};

export const updateCollege = async (
  collegeId,
  userId,
  updateData
) => {
  if (!mongoose.Types.ObjectId.isValid(collegeId)) {
    throw new Error("Invalid college ID");
  }

  const safeUpdateData = {};

  for (const field of allowedCollegeFields) {
    if (Object.prototype.hasOwnProperty.call(updateData, field)) {
      safeUpdateData[field] = updateData[field];
    }
  }

  const college = await College.findOneAndUpdate(
    {
      _id: collegeId,
      collegeAdmin: userId,
      approvalStatus: { $ne: "approved" },
    },
    {
      $set: safeUpdateData,
      $setOnInsert: {},
    },
    {
      new: true,
      runValidators: true,
    }
  );

  if (!college) {
    throw new Error("College not found or cannot be updated");
  }

  return college;
};

export const getPendingCollegeRequests = async () => {
  return College.find({
    approvalStatus: "pending",
  })
    .populate("collegeAdmin", "full_name mobile_number")
    .sort({ submittedAt: 1 });
};

export const approveCollege = async (collegeId, superAdminId) => {
  if (!mongoose.Types.ObjectId.isValid(collegeId)) {
    throw new Error("Invalid college ID");
  }

  const college = await College.findOneAndUpdate(
    {
      _id: collegeId,
      approvalStatus: "pending",
      status: "active",
    },
    {
      $set: {
        approvalStatus: "approved",
        approvedBy: superAdminId,
        approvedAt: new Date(),
        rejectionReason: null,
        visibility: "published",
      },
    },
    {
      new: true,
      runValidators: true,
    }
  );

  if (!college) {
    throw new Error("Pending college request not found");
  }

  return college;
};

export const rejectCollege = async (
  collegeId,
  superAdminId,
  rejectionReason
) => {
  if (!mongoose.Types.ObjectId.isValid(collegeId)) {
    throw new Error("Invalid college ID");
  }

  if (
    typeof rejectionReason !== "string" ||
    !rejectionReason.trim()
  ) {
    throw new Error("Rejection reason is required");
  }

  const college = await College.findOneAndUpdate(
    {
      _id: collegeId,
      approvalStatus: "pending",
    },
    {
      $set: {
        approvalStatus: "rejected",
        approvedBy: superAdminId,
        approvedAt: null,
        rejectionReason: rejectionReason.trim(),
        visibility: "draft",
      },
    },
    {
      new: true,
      runValidators: true,
    }
  );

  if (!college) {
    throw new Error("Pending college request not found");
  }

  return college;
};
