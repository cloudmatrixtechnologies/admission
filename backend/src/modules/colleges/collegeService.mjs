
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

const getSafeCollegeData = (collegeData = {}) => {
  const safeData = {};

  for (const field of allowedCollegeFields) {
    if (Object.prototype.hasOwnProperty.call(collegeData, field)) {
      safeData[field] = collegeData[field];
    }
  }

  return safeData;
};

const validateCollegeId = (collegeId) => {
  if (!mongoose.Types.ObjectId.isValid(collegeId)) {
    throw new Error("Invalid college ID");
  }
};

export const createCollege = async (collegeData, userId) => {
  const safeData = getSafeCollegeData(collegeData);

  const college = await College.create({
    ...safeData,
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
    .sort({ createdAt: -1 })
    .lean();
};

export const getCollegeById = async (collegeId) => {
  validateCollegeId(collegeId);

  const college = await College.findOne({
    _id: collegeId,
    approvalStatus: "approved",
    visibility: "published",
    status: "active",
  })
    .select("-createdBy -collegeAdmin -approvedBy")
    .lean();

  if (!college) {
    throw new Error("College not found");
  }

  return college;
};

export const getMyColleges = async (userId) => {
  return College.find({
    collegeAdmin: userId,
  })
    .sort({ createdAt: -1 })
    .lean();
};

export const updateCollege = async (
  collegeId,
  userId,
  updateData
) => {
  validateCollegeId(collegeId);

  const safeUpdateData = getSafeCollegeData(updateData);

  if (Object.keys(safeUpdateData).length === 0) {
    throw new Error("No valid college fields provided");
  }

  const existingCollege = await College.findOne({
    _id: collegeId,
    collegeAdmin: userId,
    approvalStatus: { $in: ["pending", "rejected"] },
  });

  if (!existingCollege) {
    throw new Error("College not found or cannot be updated");
  }

  const updateFields = {
    ...safeUpdateData,
  };

  if (existingCollege.approvalStatus === "rejected") {
    updateFields.approvalStatus = "pending";
    updateFields.approvedBy = null;
    updateFields.approvedAt = null;
    updateFields.rejectionReason = null;
    updateFields.visibility = "draft";
    updateFields.submittedAt = new Date();
  }

  const college = await College.findOneAndUpdate(
    {
      _id: collegeId,
      collegeAdmin: userId,
      approvalStatus: existingCollege.approvalStatus,
    },
    {
      $set: updateFields,
    },
    {
      returnDocument: "after",
      runValidators: true,
    }
  );

  if (!college) {
    throw new Error("College update failed. Please try again");
  }

  return college;
};

export const getPendingCollegeRequests = async () => {
  return College.find({
    approvalStatus: "pending",
    status: "active",
  })
    .populate("collegeAdmin", "fullName mobileNumber")
    .sort({ submittedAt: 1 })
    .lean();
};

export const approveCollege = async (collegeId, superAdminId) => {
  validateCollegeId(collegeId);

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
  validateCollegeId(collegeId);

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
      status: "active",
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
