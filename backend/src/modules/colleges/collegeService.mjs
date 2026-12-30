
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
    "coursesOffered",
    "facilities",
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

const createServiceError = (message, statusCode = 400) => {
    const error = new Error(message);
    error.statusCode = statusCode;
    return error;
};

const validateCollegeId = (collegeId) => {
    if (!mongoose.isValidObjectId(collegeId)) {
        throw createServiceError("Invalid college ID.", 400);
    }
};

export const createCollege = async (collegeData, userId) => {
    const safeData = getSafeCollegeData(collegeData);

    // Frontend field mapping
    safeData.description =
        collegeData.shortDescription || safeData.description;

    safeData.address =
        collegeData.fullAddress || safeData.address;

    safeData.district =
        collegeData.collegeLocation || safeData.district;

    safeData.email =
        collegeData.officialEmail || safeData.email;

    safeData.affiliation =
        collegeData.affiliatedUniversity || safeData.affiliation;

    safeData.website = collegeData.website || safeData.website;

    if (collegeData.establishedYear) {
        safeData.establishedYear = Number(collegeData.establishedYear);
    }

    // State default
    safeData.state = safeData.state || "Tamil Nadu";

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

    if (filters.category) query.category = filters.category;
    if (filters.district) query.district = filters.district;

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
        .populate("coursesOffered.course")
        .lean();

    if (!college) {
        throw createServiceError("College not found.", 404);
    }

    return college;
};

export const getMyColleges = async (userId) => {
    return College.find({
        collegeAdmin: userId,
    })
        .populate("coursesOffered.course")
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
        throw createServiceError(
            "No valid college fields provided.",
            400
        );
    }

    const existingCollege = await College.findOne({
        _id: collegeId,
        collegeAdmin: userId,
        approvalStatus: {
            $in: ["pending", "rejected"],
        },
    });

    if (!existingCollege) {
        throw createServiceError(
            "College not found or cannot be updated.",
            404
        );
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
        throw createServiceError(
            "College update failed. Please try again.",
            409
        );
    }

    return college;
};

export const getPendingCollegeRequests = async () => {
    return College.find({
        approvalStatus: "pending",
        status: "active",
    })
        .populate("collegeAdmin", "fullName mobileNumber")
        .populate("coursesOffered.course")
        .sort({ submittedAt: 1 })
        .lean();
};

export const approveCollege = async (
    collegeId,
    superAdminId
) => {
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
            returnDocument: "after",
            runValidators: true,
        }
    );

    if (!college) {
        throw createServiceError(
            "Pending college request not found.",
            404
        );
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
        throw createServiceError(
            "Rejection reason is required.",
            400
        );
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
            returnDocument: "after",
            runValidators: true,
        }
    );

    if (!college) {
        throw createServiceError(
            "Pending college request not found.",
            404
        );
    }

    return college;
};
