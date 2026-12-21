
import bcrypt from "bcryptjs";
import mongoose from "mongoose";

import User from "../users/userModel.mjs";
import AccountDeletionRequest from "./accountDeletionModel.mjs";
import {
    beginStudentDeletion,
} from "./studentDeletionGuardService.mjs";

import {
    createOtp,
    verifyOtp,
    discardUndeliveredOtp,
} from "../auth/otpService.mjs";

import { sendOtpSms } from "../auth/smsService.mjs";

import {
    revokeAllUserSessions,
} from "../auth/sessionService.mjs";

import {
    deletionRequestSchema,
    deletionOtpRequestSchema,
    deletionConfirmationSchema,
    deletionCancelSchema,
} from "./accountDeletionValidation.mjs";

import {
    createDeletionRequest,
    cancelDeletionRequest,
} from "./accountDeletionService.mjs";

// Create a pending account-deletion request.
export async function requestAccountDeletion(req, res) {
    try {
        const result = deletionRequestSchema.safeParse(req.body);

        if (!result.success) {
            return res.status(400).json({
                success: false,
                message: "Invalid account-deletion request.",
                errors: result.error.flatten(),
            });
        }

        if (!["parent", "student"].includes(req.user.role)) {
            return res.status(403).json({
                success: false,
                message: "Only Parent and Student accounts can request account deletion.",
            });
        }

        const deletionRequest = await createDeletionRequest({
            requestedBy: req.user.id,
            deletionType: req.user.role,
        });

        return res.status(201).json({
            success: true,
            message: "Account-deletion request created. Your account remains active until final confirmation.",
            request: {
                requestId: deletionRequest._id,
                deletionType: deletionRequest.deletionType,
                status: deletionRequest.status,
                requestedAt: deletionRequest.requestedAt,
                confirmationExpiresAt: deletionRequest.confirmationExpiresAt,
            },
        });
    } catch (error) {
        if (error.code === "ACCOUNT_ALREADY_HAS_DELETION_REQUEST") {
            return res.status(409).json({
                success: false,
                message: "An active deletion request already exists for one or more affected accounts.",
            });
        }

        if (error.code === "REQUESTER_NOT_ACTIVE") {
            return res.status(403).json({
                success: false,
                message: "Your account is not active.",
            });
        }

        if (error.code === "ROLE_MISMATCH") {
            return res.status(403).json({
                success: false,
                message: "The deletion request does not match your account type.",
            });
        }

        if (error.code === "STUDENT_PROFILE_NOT_FOUND") {
            return res.status(404).json({
                success: false,
                message: "No valid Student profile is linked to this account.",
            });
        }

        if (error.code === "LINKED_ACCOUNT_INCONSISTENCY") {
            console.error(
                "Account deletion relationship inconsistency:",
                error.message
            );

            return res.status(409).json({
                success: false,
                message: "Linked account information needs to be reviewed before deletion can be requested.",
            });
        }

        if (
            error.code === "INVALID_REQUESTER" ||
            error.code === "INVALID_DELETION_TYPE"
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid account-deletion request.",
            });
        }

        console.error(
            "Account deletion request failed:",
            error.message
        );

        return res.status(500).json({
            success: false,
            message: "Unable to create an account-deletion request. Please try again later.",
        });
    }
}

// Request an OTP for final account-deletion confirmation.
export async function requestAccountDeletionOtp(req, res) {
    try {
        const result = deletionOtpRequestSchema.safeParse(req.body);

        if (!result.success) {
            return res.status(400).json({
                success: false,
                message: "Invalid OTP request.",
                errors: result.error.flatten(),
            });
        }

        if (!["parent", "student"].includes(req.user.role)) {
            return res.status(403).json({
                success: false,
                message: "This account cannot request account-deletion verification.",
            });
        }

        const user = await User.findOne({
            _id: req.user.id,
            role: req.user.role,
            status: "active",
        })
            .select("_id mobileNumber")
            .lean();

        if (!user) {
            return res.status(403).json({
                success: false,
                message: "Your account is not active.",
            });
        }

        const pendingRequest = await AccountDeletionRequest.findOne({
            requestedBy: user._id,
            deletionType: req.user.role,
            status: "pendingConfirmation",
            confirmationExpiresAt: { $gt: new Date() },
        })
            .select("_id")
            .lean();

        if (!pendingRequest) {
            return res.status(404).json({
                success: false,
                message: "No active account-deletion request is available for confirmation.",
            });
        }

        const otpData = await createOtp(
            user.mobileNumber,
            "accountDeletion"
        );

        try {
            await sendOtpSms(
                user.mobileNumber,
                otpData.otpForDelivery
            );
        } catch (error) {
            try {
                await discardUndeliveredOtp({
                    otpRecordId: otpData.otpRecordId,
                    otpHash: otpData.otpHash,
                });
            } catch {
                // Do not expose internal errors or OTP details.
            }

            throw error;
        }

        return res.status(200).json({
            success: true,
            message: "If your registered mobile number is eligible, an OTP has been sent.",
            expiresAt: otpData.expiresAt,
        });
    } catch (error) {
        if (error.message === "OTP_RESEND_COOLDOWN") {
            return res.status(429).json({
                success: false,
                message: "Please wait before requesting another OTP.",
            });
        }

        if (
            typeof error.message === "string" &&
            error.message.startsWith("SMS_PROVIDER_")
        ) {
            return res.status(503).json({
                success: false,
                message: "OTP delivery is currently unavailable.",
            });
        }

        console.error(
            "Account deletion OTP request failed:",
            error.message
        );

        return res.status(500).json({
            success: false,
            message: "Unable to request account-deletion verification. Please try again later.",
        });
    }
}

// Confirm account deletion after password and OTP verification.
export async function confirmAccountDeletion(req, res) {
    let mongoSession = null;

    try {
        const result = deletionConfirmationSchema.safeParse(req.body);

        if (!result.success) {
            return res.status(400).json({
                success: false,
                message: "Invalid account-deletion confirmation.",
                errors: result.error.flatten(),
            });
        }

        if (!["parent", "student"].includes(req.user.role)) {
            return res.status(403).json({
                success: false,
                message: "This account cannot confirm account deletion.",
            });
        }

        const { currentPassword, otp } = result.data;

        const user = await User.findOne({
            _id: req.user.id,
            role: req.user.role,
            status: "active",
        }).select("+passwordHash mobileNumber");

        if (!user) {
            return res.status(403).json({
                success: false,
                message: "Your account is not active.",
            });
        }

        const passwordMatches = await bcrypt.compare(
            currentPassword,
            user.passwordHash
        );

        if (!passwordMatches) {
            return res.status(401).json({
                success: false,
                message: "The current password is incorrect.",
            });
        }

        const otpResult = await verifyOtp(
            user.mobileNumber,
            "accountDeletion",
            otp
        );

        if (!otpResult.verified) {
            return res.status(400).json({
                success: false,
                message: "The OTP is invalid or expired. Please request a new OTP.",
            });
        }

        mongoSession = await mongoose.startSession();

        let confirmedRequest = null;

        await mongoSession.withTransaction(async () => {
            const now = new Date();

            const deletionRequest =
                await AccountDeletionRequest.findOneAndUpdate(
                    {
                        requestedBy: user._id,
                        deletionType: req.user.role,
                        status: "pendingConfirmation",
                        confirmationExpiresAt: { $gt: now },
                    },
                    {
                        $set: {
                            status: "confirmed",
                            confirmedAt: now,
                        },
                    },
                    {
                        returnDocument: 'after',
                        session: mongoSession,
                    }
                );

            if (!deletionRequest) {
                throw new Error("DELETION_REQUEST_NOT_AVAILABLE");
            }

            // Validate the affected account ID list.
            if (
                !Array.isArray(deletionRequest.affectedUserIds) ||
                deletionRequest.affectedUserIds.length === 0
            ) {
                throw new Error(
                    "DELETION_REQUEST_ACCOUNT_LIST_INVALID"
                );
            }

            const affectedUserIds =
                deletionRequest.affectedUserIds.map((userId) => {
                    if (!mongoose.isValidObjectId(userId)) {
                        throw new Error(
                            "DELETION_REQUEST_ACCOUNT_LIST_INVALID"
                        );
                    }

                    return userId.toString();
                });

            const uniqueAffectedUserIds = [
                ...new Set(affectedUserIds),
            ];

            if (
                uniqueAffectedUserIds.length !== affectedUserIds.length ||
                !uniqueAffectedUserIds.includes(user._id.toString())
            ) {
                throw new Error(
                    "DELETION_REQUEST_ACCOUNT_LIST_INVALID"
                );
            }

            // Validate the affected Student profile ID list.
            if (!Array.isArray(deletionRequest.affectedStudentIds)) {
                throw new Error(
                    "DELETION_AFFECTED_STUDENT_LIST_INVALID"
                );
            }

            const affectedStudentIds =
                deletionRequest.affectedStudentIds.map((studentId) => {
                    if (!mongoose.isValidObjectId(studentId)) {
                        throw new Error(
                            "DELETION_AFFECTED_STUDENT_LIST_INVALID"
                        );
                    }

                    return studentId.toString();
                });

            const uniqueAffectedStudentIds = [
                ...new Set(affectedStudentIds),
            ];

            if (
                uniqueAffectedStudentIds.length !== affectedStudentIds.length ||
                (
                    deletionRequest.deletionType === "student" &&
                    uniqueAffectedStudentIds.length !== 1
                )
            ) {
                throw new Error(
                    "DELETION_AFFECTED_STUDENT_LIST_INVALID"
                );
            }

            // Close the operation gate for every affected Student.
            // These guard updates participate in the same transaction.
            for (const studentId of uniqueAffectedStudentIds) {
                await beginStudentDeletion({
                    studentId,
                    deletionRequestId: deletionRequest._id,
                    session: mongoSession,
                });
            }

            const updateResult = await User.updateMany(
                {
                    _id: { $in: deletionRequest.affectedUserIds },
                    status: "active",
                },
                {
                    $set: {
                        status: "deletionPending",
                    },
                },
                {
                    session: mongoSession,
                }
            );

            if (
                updateResult.matchedCount !==
                uniqueAffectedUserIds.length
            ) {
                throw new Error(
                    "DELETION_AFFECTED_ACCOUNT_MISMATCH"
                );
            }

            for (const affectedUserId of deletionRequest.affectedUserIds) {
                await revokeAllUserSessions(
                    affectedUserId,
                    mongoSession
                );
            }

            confirmedRequest = deletionRequest;
        });

        if (!confirmedRequest) {
            throw new Error("DELETION_CONFIRMATION_FAILED");
        }

        return res.status(200).json({
            success: true,
            message: "Account deletion confirmed. Your account and linked accounts have been disabled. Data cleanup has not yet been completed.",
            request: {
                requestId: confirmedRequest._id,
                deletionType: confirmedRequest.deletionType,
                status: confirmedRequest.status,
                confirmedAt: confirmedRequest.confirmedAt,
            },
        });
    } catch (error) {
        if (error.message === "DELETION_REQUEST_NOT_AVAILABLE") {
            return res.status(409).json({
                success: false,
                message: "The deletion request is no longer pending or has expired.",
            });
        }

        if (
            error.message === "DELETION_REQUEST_ACCOUNT_LIST_INVALID" ||
            error.message === "DELETION_AFFECTED_ACCOUNT_MISMATCH" ||
            error.message === "DELETION_AFFECTED_STUDENT_LIST_INVALID" ||
            error.code === "STUDENT_DELETION_GUARD_CONFLICT"
        ) {
            console.error(
                "Account deletion confirmation consistency error:",
                error.message
            );

            return res.status(409).json({
                success: false,
                message: "The affected account information needs to be reviewed before deletion can continue.",
            });
        }

        console.error(
            "Account deletion confirmation failed:",
            error.message
        );

        return res.status(500).json({
            success: false,
            message: "Unable to confirm account deletion. Please try again later.",
        });
    } finally {
        if (mongoSession) {
            await mongoSession.endSession();
        }
    }
}

// Cancel a pending account-deletion request.
export async function cancelAccountDeletion(req, res) {
    try {
        const result = deletionCancelSchema.safeParse(req.body);

        if (!result.success) {
            return res.status(400).json({
                success: false,
                message: "Invalid cancellation request.",
                errors: result.error.flatten(),
            });
        }

        if (!["parent", "student"].includes(req.user.role)) {
            return res.status(403).json({
                success: false,
                message: "This account cannot cancel account deletion.",
            });
        }

        const cancellation = await cancelDeletionRequest({
            requestId: result.data.requestId,
            requestedBy: req.user.id,
        });

        if (cancellation.status === "expired") {
            return res.status(409).json({
                success: false,
                message: "The deletion request has expired and its locks have been released.",
                request: cancellation,
            });
        }

        return res.status(200).json({
            success: true,
            message: "The account-deletion request has been cancelled. Your account remains active.",
            request: cancellation,
        });
    } catch (error) {
        if (error.code === "INVALID_CANCELLATION_REQUEST") {
            return res.status(400).json({
                success: false,
                message: "Invalid cancellation request.",
            });
        }

        if (error.code === "DELETION_REQUEST_NOT_FOUND") {
            return res.status(404).json({
                success: false,
                message: "The deletion request was not found.",
            });
        }

        if (error.code === "DELETION_REQUEST_NOT_CANCELLABLE") {
            return res.status(409).json({
                success: false,
                message: "Only pending deletion requests can be cancelled.",
            });
        }

        console.error(
            "Account deletion cancellation failed:",
            error.message
        );

        return res.status(500).json({
            success: false,
            message: "Unable to cancel the account-deletion request. Please try again later.",
        });
    }
}
