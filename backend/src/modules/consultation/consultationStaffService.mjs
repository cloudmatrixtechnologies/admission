
import mongoose from "mongoose";
import bcrypt from "bcryptjs";

import User from "../users/userModel.mjs";
import { normalizeMobile } from "../../utils/normalizeMobile.mjs";
import { consumeVerificationGrant } from "../auth/verificationGrantService.mjs";

const allowedPermissionFields = [
    "viewLeads",
    "updateLeads",
    "viewStudents",
    "viewCertificates",
    "manageFollowUps",
];

function createServiceError(message, statusCode = 400) {
    const error = new Error(message);
    error.statusCode = statusCode;
    return error;
}

function validateObjectId(id, fieldName) {
    if (!mongoose.isValidObjectId(id)) {
        throw createServiceError(`Invalid ${fieldName}.`);
    }
}

// Validate staff permissions.
function validateStaffPermissions(permissions = {}) {
    if (
        !permissions ||
        typeof permissions !== "object" ||
        Array.isArray(permissions)
    ) {
        throw createServiceError("Invalid staff permissions.");
    }

    const safePermissions = {};

    for (const field of allowedPermissionFields) {
        if (Object.prototype.hasOwnProperty.call(permissions, field)) {
            if (typeof permissions[field] !== "boolean") {
                throw createServiceError(
                    `Permission ${field} must be true or false.`
                );
            }

            safePermissions[field] = permissions[field];
        } else {
            safePermissions[field] = false;
        }
    }

    const unknownFields = Object.keys(permissions).filter(
        (field) => !allowedPermissionFields.includes(field)
    );

    if (unknownFields.length > 0) {
        throw createServiceError("Unknown staff permission provided.");
    }

    return safePermissions;
}

// Verify Consultation Admin.
async function getConsultationAdmin(consultationAdminId) {
    validateObjectId(consultationAdminId, "consultation admin ID");

    const consultationAdmin = await User.findOne({
        _id: consultationAdminId,
        role: "consultationAdmin",
        status: "active",
    }).select("_id");

    if (!consultationAdmin) {
        throw createServiceError(
            "Consultation Admin not found or access denied.",
            404
        );
    }

    return consultationAdmin;
}

// Create Consultation Staff.
export async function createConsultationStaff(
    consultationAdminId,
    staffData
) {
    await getConsultationAdmin(consultationAdminId);

    const {
        fullName,
        mobileNumber,
        mobileCountry,
        password,
        permissions = {},
    } = staffData;

    if (
        typeof fullName !== "string" ||
        !fullName.trim() ||
        typeof mobileNumber !== "string" ||
        typeof password !== "string" ||
        password.length < 8
    ) {
        throw createServiceError(
            "Valid name, mobile number and password of at least 8 characters are required."
        );
    }

    if (Buffer.byteLength(password, "utf8") > 72) {
        throw createServiceError(
            "Password must not exceed 72 UTF-8 bytes."
        );
    }

    const safePermissions = validateStaffPermissions(permissions);

    let normalizedMobile;

    try {
        normalizedMobile = normalizeMobile(mobileNumber, mobileCountry);
    } catch {
        throw createServiceError("Please enter a valid mobile number.");
    }

    const existingUser = await User.findOne({
        mobileNumber: normalizedMobile,
    }).select("_id");

    if (existingUser) {
        throw createServiceError(
            "This mobile number is already registered.",
            409
        );
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const staff = await User.create({
        fullName: fullName.trim(),
        mobileNumber: normalizedMobile,
        role: "consultationStaff",
        createdBy: consultationAdminId,
        passwordHash,
        permissions: safePermissions,
        status: "pending",
        mobileVerifiedAt: null,
    });

    return {
        id: staff._id,
        fullName: staff.fullName,
        mobileNumber: staff.mobileNumber,
        role: staff.role,
        permissions: staff.permissions,
        status: staff.status,
        createdAt: staff.createdAt,
    };
}

// Get Consultation Staff list.
export async function getConsultationStaff(consultationAdminId) {
    await getConsultationAdmin(consultationAdminId);

    return User.find({
        createdBy: consultationAdminId,
        role: "consultationStaff",
    })
        .select(
            "_id fullName mobileNumber role status permissions createdAt updatedAt"
        )
        .sort({ createdAt: -1 })
        .lean();
}

// Update Consultation Staff.
export async function updateConsultationStaff(
    consultationAdminId,
    staffId,
    updateData
) {
    await getConsultationAdmin(consultationAdminId);
    validateObjectId(staffId, "staff ID");

    const safeUpdates = {};

    const allowedFields = ["fullName", "status"];

    for (const field of allowedFields) {
        if (Object.prototype.hasOwnProperty.call(updateData, field)) {
            safeUpdates[field] = updateData[field];
        }
    }

    if (
        safeUpdates.fullName !== undefined &&
        (
            typeof safeUpdates.fullName !== "string" ||
            !safeUpdates.fullName.trim()
        )
    ) {
        throw createServiceError("Please enter a valid staff name.");
    }

    if (safeUpdates.fullName !== undefined) {
        safeUpdates.fullName = safeUpdates.fullName.trim();
    }

    if (
        safeUpdates.status !== undefined &&
        !["pending", "active", "blocked"].includes(safeUpdates.status)
    ) {
        throw createServiceError("Invalid staff account status.");
    }

    if (Object.prototype.hasOwnProperty.call(updateData, "permissions")) {
        safeUpdates.permissions = validateStaffPermissions(
            updateData.permissions
        );
    }

    if (Object.keys(safeUpdates).length === 0) {
        throw createServiceError("No valid staff fields provided.");
    }

    const staff = await User.findOneAndUpdate(
        {
            _id: staffId,
            createdBy: consultationAdminId,
            role: "consultationStaff",
        },
        {
            $set: safeUpdates,
        },
        {
           returnDocument: "after",
            runValidators: true,
        }
    ).select(
        "_id fullName mobileNumber role status permissions createdAt updatedAt"
    );

    if (!staff) {
        throw createServiceError("Staff account not found.", 404);
    }

    return staff;
}

// Delete Consultation Staff.
export async function deleteConsultationStaff(
    consultationAdminId,
    staffId
) {
    await getConsultationAdmin(consultationAdminId);
    validateObjectId(staffId, "staff ID");

    const staff = await User.findOneAndDelete({
        _id: staffId,
        createdBy: consultationAdminId,
        role: "consultationStaff",
    });

    if (!staff) {
        throw createServiceError("Staff account not found.", 404);
    }

    return {
        id: staff._id,
        message: "Staff account deleted successfully.",
    };
}

// Activate Consultation Staff after mobile OTP verification.
export async function activateConsultationStaff(
    mobileNumber,
    mobileCountry,
    verificationToken
) {
    if (
        typeof verificationToken !== "string" ||
        !/^[A-Za-z0-9_-]{43}$/.test(verificationToken)
    ) {
        throw createServiceError("Invalid verification token.");
    }

    let normalizedMobile;

    try {
        normalizedMobile = normalizeMobile(mobileNumber, mobileCountry);
    } catch {
        throw createServiceError("Please enter a valid mobile number.");
    }

    const session = await mongoose.startSession();

    try {
        let activatedStaff;

        await session.withTransaction(async () => {
            const pendingStaff = await User.findOne({
                mobileNumber: normalizedMobile,
                role: "consultationStaff",
                status: "pending",
                mobileVerifiedAt: null,
            })
                .select("_id")
                .session(session);

            if (!pendingStaff) {
                throw createServiceError(
                    "Pending Consultation Staff account not found.",
                    404
                );
            }

            await consumeVerificationGrant({
                mobile: normalizedMobile,
                purpose: "registration",
                token: verificationToken,
                session,
            });

            activatedStaff = await User.findOneAndUpdate(
                {
                    _id: pendingStaff._id,
                    role: "consultationStaff",
                    status: "pending",
                    mobileVerifiedAt: null,
                },
                {
                    $set: {
                        status: "active",
                        mobileVerifiedAt: new Date(),
                    },
                },
                {
                    returnDocument: "after",
                    runValidators: true,
                    session,
                }
            ).select("_id fullName mobileNumber role status");

            if (!activatedStaff) {
                throw createServiceError(
                    "Staff activation failed. Please try again.",
                    409
                );
            }
        });

        return activatedStaff;
    } finally {
        await session.endSession();
    }
}

