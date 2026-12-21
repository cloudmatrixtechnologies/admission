
import { randomUUID } from "node:crypto";
import mongoose from "mongoose";

import AccountDeletionRequest from "./accountDeletionModel.mjs";
import StudentDeletionGuard from "./studentDeletionGuardModel.mjs";
import {
    assertAccountDeletionTestEnvironment,
} from "./accountDeletionSafety.mjs";

import {
    claimStudentDeletionCleanup,
    heartbeatStudentDeletionCleanup,
    releaseStudentDeletionCleanup,
} from "./studentDeletionGuardService.mjs";

import Student from "../students/studentModel.mjs";
import Family from "../family/familyModel.mjs";
import Wishlist from "../wishlist/wishlistModel.mjs";
import User from "../users/userModel.mjs";
import Session from "../auth/sessionModel.mjs";
import OTP from "../auth/otpModel.mjs";
import AccountDeletionLock from "./accountDeletionLockModel.mjs";

import StudentDocument from "../studentDocuments/studentDocumentModel.mjs";
import StudentDocumentUploadAttempt from "../studentDocuments/studentDocumentUploadAttemptModel.mjs";

import { deleteStudentPhoto } from "../../services/storages/studentPhotoStorageService.mjs";
import { deleteDocumentAsset } from "../../services/storages/studentDocumentStorageService.mjs";

const CLEANUP_LEASE_DURATION_MS = 2 * 60 * 1000;
const CLEANUP_HEARTBEAT_INTERVAL_MS = 45 * 1000;

// Validate an ID list and return normalized string IDs.
function validateIdList(values, errorCode, { allowEmpty = false } = {}) {
    if (!Array.isArray(values)) {
        throw new Error(errorCode);
    }

    if (!allowEmpty && values.length === 0) {
        throw new Error(errorCode);
    }

    const normalizedIds = values.map((id) => {
        if (!mongoose.isValidObjectId(id)) {
            throw new Error(errorCode);
        }

        return id.toString();
    });

    if (new Set(normalizedIds).size !== normalizedIds.length) {
        throw new Error(errorCode);
    }

    return normalizedIds;
}

// Validate the immutable account and Student lists on a deletion request.
function validateDeletionRequestLists(request) {
    if (
        !request ||
        !mongoose.isValidObjectId(request._id) ||
        !mongoose.isValidObjectId(request.requestedBy)
    ) {
        throw new Error("DELETION_REQUEST_INVALID");
    }

    if (
        request.deletionType !== "parent" &&
        request.deletionType !== "student"
    ) {
        throw new Error("INVALID_DELETION_TYPE");
    }

    const userIds = validateIdList(
        request.affectedUserIds,
        "DELETION_REQUEST_ACCOUNT_LIST_INVALID"
    );

    const studentIds = validateIdList(
        request.affectedStudentIds,
        "DELETION_AFFECTED_STUDENT_LIST_INVALID",
        { allowEmpty: request.deletionType === "parent" }
    );

    const requestedById = request.requestedBy.toString();

    if (!userIds.includes(requestedById)) {
        throw new Error("DELETION_REQUEST_ACCOUNT_LIST_INVALID");
    }

    if (
        request.deletionType === "student" &&
        (userIds.length !== 1 || studentIds.length !== 1)
    ) {
        throw new Error("DELETION_REQUEST_ACCOUNT_LIST_INVALID");
    }

    return {
        userIds,
        studentIds,
    };
}

// Read and validate completed progress IDs against the original request IDs.
function getCompletedProgressIds(progressIds, allowedIds, errorCode) {
    const completedIds = validateIdList(
        progressIds || [],
        errorCode,
        { allowEmpty: true }
    );

    const allowedSet = new Set(allowedIds);

    for (const id of completedIds) {
        if (!allowedSet.has(id)) {
            throw new Error(errorCode);
        }
    }

    return new Set(completedIds);
}
// Verify every account that still needs deletion has a lock
// belonging to this exact deletion request.
async function validateAccountDeletionLocks({
    requestId,
    userIds,
    completedUserIds,
}) {
    const remainingUserIds = userIds.filter(
        (userId) => !completedUserIds.has(userId)
    );

    // Previously deleted accounts no longer need deletion locks.
    if (remainingUserIds.length === 0) {
        return;
    }

    const locks = await AccountDeletionLock.find({
        user: { $in: remainingUserIds },
    })
        .select("user deletionRequest")
        .lean();

    if (locks.length !== remainingUserIds.length) {
        throw new Error("ACCOUNT_DELETION_LOCK_MISMATCH");
    }

    const locksByUserId = new Map(
        locks.map((lock) => [
            lock.user.toString(),
            lock.deletionRequest?.toString(),
        ])
    );

    if (locksByUserId.size !== remainingUserIds.length) {
        throw new Error("ACCOUNT_DELETION_LOCK_MISMATCH");
    }

    for (const userId of remainingUserIds) {
        if (
            locksByUserId.get(userId) !== requestId.toString()
        ) {
            throw new Error("ACCOUNT_DELETION_LOCK_MISMATCH");
        }
    }
}
// Validate that an S3 object key belongs to the exact Student being deleted.


function validateStudentStorageKey(storageKey, studentId, storageType) {
    const invalidError =
        storageType === "photo"
            ? "STUDENT_PHOTO_STORAGE_KEY_INVALID"
            : "STUDENT_DOCUMENT_STORAGE_KEY_INVALID";

    const mismatchError =
        storageType === "photo"
            ? "STUDENT_PHOTO_STORAGE_KEY_MISMATCH"
            : "STUDENT_DOCUMENT_STORAGE_KEY_MISMATCH";

    if (
        typeof storageKey !== "string" ||
        !storageKey ||
        storageKey !== storageKey.trim() ||
        storageKey.includes("\\") ||
        /[\u0000-\u001F\u007F]/.test(storageKey)
    ) {
        throw new Error(invalidError);
    }

    if (
        typeof studentId !== "string" ||
        !/^[a-fA-F0-9]{24}$/.test(studentId)
    ) {
        throw new Error(mismatchError);
    }

    const parts = storageKey.split("/");

    if (
        parts.some(
            (part) =>
                !part ||
                part !== part.trim() ||
                part === "." ||
                part === ".."
        )
    ) {
        throw new Error(invalidError);
    }

    if (storageType === "photo") {
        if (
            parts.length !== 3 ||
            parts[0] !== "student-photos" ||
            parts[1] !== studentId
        ) {
            throw new Error(mismatchError);
        }

        return storageKey;
    }

    if (storageType === "document") {
        const expectedPrefix = `student-${studentId}-`;

        if (
            parts.length !== 2 ||
            parts[0] !== "originals" ||
            !parts[1].startsWith(expectedPrefix) ||
            parts[1].length <= expectedPrefix.length
        ) {
            throw new Error(mismatchError);
        }

        return storageKey;
    }

    throw new Error(invalidError);
}



function throwIfAborted(signal) {
    if (!signal || typeof signal.aborted !== "boolean") {
        throw new Error("CLEANUP_ABORT_SIGNAL_REQUIRED");
    }

    if (signal.aborted) {
        throw signal.reason || new Error("CLEANUP_LEASE_LOST");
    }
}

// Start automatic renewal of one cleanup lease.
// A transaction can pause renewal while it writes its own lease fence.
function startLeaseHeartbeat({ renew }) {
    let stopped = false;
    let paused = false;
    let heartbeatRunning = false;
    let heartbeatError = null;

    const controller = new AbortController();

    function assertHealthy() {
        if (heartbeatError) {
            throw heartbeatError;
        }

        throwIfAborted(controller.signal);
    }

    const interval = setInterval(async () => {
        if (stopped || paused || heartbeatRunning) return;

        heartbeatRunning = true;

        try {
            await renew();
        } catch (error) {
            heartbeatError = error;
            controller.abort(error);
        } finally {
            heartbeatRunning = false;
        }
    }, CLEANUP_HEARTBEAT_INTERVAL_MS);

    interval.unref();

    return {
        signal: controller.signal,

        assertHealthy,

        async pause() {
            if (stopped) {
                throw new Error("CLEANUP_HEARTBEAT_STOPPED");
            }

            paused = true;

            // Wait for a renewal that started before the pause.
            while (heartbeatRunning) {
                await new Promise((resolve) => setTimeout(resolve, 10));
            }

            // If the heartbeat had already failed, restore its normal
            // state before reporting the error.
            try {
                assertHealthy();
            } catch (error) {
                paused = false;
                throw error;
            }
        },

        resume() {
            if (!stopped) {
                paused = false;
            }
        },

        async stop() {
            stopped = true;
            clearInterval(interval);

            while (heartbeatRunning) {
                await new Promise((resolve) => setTimeout(resolve, 10));
            }
        },
    };
}

// Claim one confirmed or retryable account-deletion request.

export async function claimAccountDeletionCleanup({
    cleanupLeaseDurationMs = CLEANUP_LEASE_DURATION_MS,
    requestId = null,
} = {}) {
    assertAccountDeletionTestEnvironment();

    if (
        !Number.isInteger(cleanupLeaseDurationMs) ||
        cleanupLeaseDurationMs <= 0
    ) {
        throw new Error("INVALID_CLEANUP_LEASE_DURATION");
    }

    if (
        requestId !== null &&
        !mongoose.isValidObjectId(requestId)
    ) {
        throw new Error("INVALID_CLEANUP_REQUEST_ID");
    }

    const now = new Date();
    const cleanupLeaseToken = randomUUID();

    const filter = {
        status: {
            $in: [
                "confirmed",
                "partiallyCompleted",
                "processing",
            ],
        },
        $or: [
            { cleanupLeaseExpiresAt: null },
            { cleanupLeaseExpiresAt: { $exists: false } },
            { cleanupLeaseExpiresAt: { $lte: now } },
        ],
    };

    if (requestId !== null) {
        filter._id = new mongoose.Types.ObjectId(requestId);
    }

    const request = await AccountDeletionRequest.findOneAndUpdate(
        filter,
        {
            $set: {
                status: "processing",
                processingStartedAt: now,
                cleanupLeaseToken,
                cleanupLeaseExpiresAt: new Date(
                    now.getTime() + cleanupLeaseDurationMs
                ),
            },
        },
        {
            returnDocument: 'after',
            sort: { confirmedAt: 1, requestedAt: 1 },
        }
    ).lean();

    if (!request) return null;

    return {
        request,
        cleanupLeaseToken,
    };
}


// Renew the account-deletion request lease.
export async function renewAccountDeletionCleanupLease({
    requestId,
    cleanupLeaseToken,
    cleanupLeaseDurationMs = CLEANUP_LEASE_DURATION_MS,
}) {
    if (
        !requestId ||
        !cleanupLeaseToken ||
        !Number.isInteger(cleanupLeaseDurationMs) ||
        cleanupLeaseDurationMs <= 0
    ) {
        throw new Error("INVALID_CLEANUP_LEASE");
    }

    const now = new Date();

    const updatedRequest =
        await AccountDeletionRequest.findOneAndUpdate(
            {
                _id: requestId,
                status: "processing",
                cleanupLeaseToken,
                cleanupLeaseExpiresAt: { $gt: now },
            },
            {
                $set: {
                    cleanupLeaseExpiresAt: new Date(
                        now.getTime() + cleanupLeaseDurationMs
                    ),
                },
            },
            { returnDocument: 'after' }
        ).select("_id cleanupLeaseExpiresAt");

    if (!updatedRequest) {
        throw new Error("ACCOUNT_DELETION_CLEANUP_LEASE_LOST");
    }

    return updatedRequest;
}

// Start automatic renewal for the whole account-deletion request.
export function startAccountDeletionRequestLeaseHeartbeat({
    requestId,
    cleanupLeaseToken,
    cleanupLeaseDurationMs = CLEANUP_LEASE_DURATION_MS,
}) {
    return startLeaseHeartbeat({
        renew: () =>
            renewAccountDeletionCleanupLease({
                requestId,
                cleanupLeaseToken,
                cleanupLeaseDurationMs,
            }),
    });
}

// Release a failed attempt so another worker can retry it.
export async function releaseAccountDeletionCleanupLease({
    requestId,
    cleanupLeaseToken,
    error,
}) {
    if (!requestId || !cleanupLeaseToken) {
        throw new Error("INVALID_CLEANUP_LEASE");
    }

    const errorMessage = String(
        error?.message || error || "Unknown cleanup error"
    ).slice(0, 1000);

    const updatedRequest =
        await AccountDeletionRequest.findOneAndUpdate(
            {
                _id: requestId,
                status: "processing",
                cleanupLeaseToken,
                cleanupLeaseExpiresAt: { $gt: new Date() },
            },
            {
                $set: {
                    status: "partiallyCompleted",
                    lastError: errorMessage,
                    cleanupLeaseToken: null,
                    cleanupLeaseExpiresAt: null,
                },
            },
            { returnDocument: 'after' }
        ).select("_id status lastError");

    if (!updatedRequest) {
        throw new Error("ACCOUNT_DELETION_CLEANUP_LEASE_LOST");
    }

    return updatedRequest;
}

// Record Student cleanup progress only while this worker owns the request lease.
async function recordStudentCleanupProgress({
    requestId,
    cleanupLeaseToken,
    studentId,
}) {
    const now = new Date();

    const result = await AccountDeletionRequest.updateOne(
        {
            _id: requestId,
            status: "processing",
            cleanupLeaseToken,
            cleanupLeaseExpiresAt: { $gt: now },
        },
        {
            $addToSet: {
                "cleanupProgress.completedStudentIds": studentId,
            },
            $set: {
                "cleanupProgress.lastStudentCompletedAt": now,
            },
        }
    );

    if (result.matchedCount !== 1) {
        throw new Error("ACCOUNT_DELETION_CLEANUP_LEASE_LOST");
    }

    return {
        recorded: true,
    };
}

// Clean up one Student's platform-owned data.
// The caller must provide the active account-request lease and heartbeat.
export async function cleanupStudentAccountData({
    studentId,
    deletionRequestId,
    requestId,
    cleanupLeaseToken,
    requestSignal,
    requestHeartbeat,
}) {
    assertAccountDeletionTestEnvironment();
    throwIfAborted(requestSignal);

    if (
        !mongoose.isValidObjectId(studentId) ||
        !mongoose.isValidObjectId(deletionRequestId) ||
        !mongoose.isValidObjectId(requestId) ||
        requestId.toString() !== deletionRequestId.toString() ||
        !cleanupLeaseToken ||
        !requestHeartbeat ||
        typeof requestHeartbeat.pause !== "function" ||
        typeof requestHeartbeat.resume !== "function" ||
        typeof requestHeartbeat.assertHealthy !== "function"
    ) {
        throw new Error("ACCOUNT_DELETION_CLEANUP_LEASE_REQUIRED");
    }

    // Check whether this Student was already cleaned by this request.
    const existingGuard = await StudentDeletionGuard.findOne({
        student: studentId,
    })
        .select("deletionStatus deletionRequest")
        .lean();

    throwIfAborted(requestSignal);

    if (
        existingGuard?.deletionStatus === "completed" &&
        existingGuard.deletionRequest?.toString() ===
        deletionRequestId.toString()
    ) {
        await recordStudentCleanupProgress({
            requestId,
            cleanupLeaseToken,
            studentId,
        });

        return {
            completed: true,
            alreadyCompleted: true,
        };
    }

    // Claim the Student-specific cleanup lease.
    const studentClaim = await claimStudentDeletionCleanup({
        studentId,
        deletionRequestId,
        cleanupLeaseDurationMs: CLEANUP_LEASE_DURATION_MS,
    });

    if (!studentClaim.claimed) {
        throw new Error(
            `STUDENT_CLEANUP_NOT_CLAIMED: ${studentClaim.reason}`
        );
    }

    const {
        cleanupLeaseToken: studentCleanupLeaseToken,
    } = studentClaim;

    const studentHeartbeat = startLeaseHeartbeat({
        renew: () =>
            heartbeatStudentDeletionCleanup({
                studentId,
                deletionRequestId,
                cleanupLeaseToken: studentCleanupLeaseToken,
                cleanupLeaseDurationMs: CLEANUP_LEASE_DURATION_MS,
            }),
    });

    const combinedSignal = AbortSignal.any([
        requestSignal,
        studentHeartbeat.signal,
    ]);

    const assertHealthy = () => {
        throwIfAborted(combinedSignal);
        requestHeartbeat.assertHealthy();
        studentHeartbeat.assertHealthy();
    };

    let requestHeartbeatPaused = false;
    let studentHeartbeatPaused = false;
    let studentCleanupCommitted = false;

    try {
        assertHealthy();

        // Read the Student's photo and document storage keys.
        const student = await Student.findById(studentId)
            .select("photo.storageKey")
            .lean();

        const documents = await StudentDocument.find({
            student: studentId,
        })
            .select("originalStorageKey")
            .lean();

        const uploadAttempts =
            await StudentDocumentUploadAttempt.find({
                student: studentId,
            })
                .select("originalStorageKey")
                .lean();

        assertHealthy();

        // Collect and validate all document storage keys before S3 deletion.
        const documentStorageKeys = new Set();

        for (const document of documents) {
            const storageKey = validateStudentStorageKey(
                document.originalStorageKey,
                studentId,
                "document"
            );

            documentStorageKeys.add(storageKey);
        }

        for (const attempt of uploadAttempts) {
            const storageKey = validateStudentStorageKey(
                attempt.originalStorageKey,
                studentId,
                "document"
            );

            documentStorageKeys.add(storageKey);
        }

        // Validate the photo key before deleting any S3 objects.
        const rawPhotoStorageKey = student?.photo?.storageKey;

        const photoStorageKey =
            rawPhotoStorageKey === undefined ||
                rawPhotoStorageKey === null
                ? null
                : validateStudentStorageKey(
                    rawPhotoStorageKey,
                    studentId,
                    "photo"
                );

        // Delete the Student photo with cancellation support.
        if (photoStorageKey) {
            assertHealthy();

            await deleteStudentPhoto(
                photoStorageKey,
                {
                    signal: combinedSignal,
                }
            );

            assertHealthy();
        }

        // Delete document originals from S3 before removing MongoDB metadata.
        for (const storageKey of documentStorageKeys) {
            assertHealthy();

            await deleteDocumentAsset({
                storageKey,
                signal: combinedSignal,
            });

            assertHealthy();
        }

        // Both leases must be healthy before starting MongoDB cleanup.
        assertHealthy();



        try {
            // Pause the request heartbeat first.
            await requestHeartbeat.pause();
            requestHeartbeatPaused = true;

            // Then pause the Student heartbeat.
            await studentHeartbeat.pause();
            studentHeartbeatPaused = true;

            assertHealthy();

            const mongoSession = await mongoose.startSession();

            try {
                await mongoSession.withTransaction(
                    async () => {
                        assertHealthy();

                        const now = new Date();
                        const leaseExpiresAt = new Date(
                            now.getTime() +
                            CLEANUP_LEASE_DURATION_MS
                        );

                        // Fence and renew the account-request lease.
                        const requestFence =
                            await AccountDeletionRequest.updateOne(
                                {
                                    _id: requestId,
                                    status: "processing",
                                    cleanupLeaseToken,
                                    cleanupLeaseExpiresAt: {
                                        $gt: now,
                                    },
                                },
                                {
                                    $addToSet: {
                                        "cleanupProgress.completedStudentIds":
                                            studentId,
                                    },
                                    $set: {
                                        "cleanupProgress.lastStudentCompletedAt":
                                            now,
                                        cleanupLeaseExpiresAt:
                                            leaseExpiresAt,
                                    },
                                },
                                {
                                    session: mongoSession,
                                }
                            );

                        if (requestFence.matchedCount !== 1) {
                            throw new Error(
                                "ACCOUNT_DELETION_CLEANUP_LEASE_LOST"
                            );
                        }

                        assertHealthy();

                        // Fence and renew the Student-specific cleanup lease.
                        const studentFence =
                            await StudentDeletionGuard.updateOne(
                                {
                                    student: studentId,
                                    deletionRequest: deletionRequestId,
                                    deletionStatus: "cleaning",
                                    cleanupLeaseToken:
                                        studentCleanupLeaseToken,
                                    cleanupLeaseUntil: {
                                        $gt: now,
                                    },
                                },
                                {
                                    $set: {
                                        cleanupLeaseUntil:
                                            leaseExpiresAt,
                                    },
                                },
                                {
                                    session: mongoSession,
                                }
                            );

                        if (studentFence.matchedCount !== 1) {
                            throw new Error("CLEANUP_LEASE_LOST");
                        }

                        assertHealthy();

                        // Remove Student-owned document metadata.
                        await StudentDocument.deleteMany(
                            {
                                student: studentId,
                            },
                            {
                                session: mongoSession,
                            }
                        );

                        await StudentDocumentUploadAttempt.deleteMany(
                            {
                                student: studentId,
                            },
                            {
                                session: mongoSession,
                            }
                        );

                        assertHealthy();

                        // Family data is Parent-owned and shared across all Student profiles.
                        // Do not delete it when an individual Student is removed.
                        await Wishlist.deleteMany(
                            {
                                student: studentId,
                            },
                            {
                                session: mongoSession,
                            }
                        );

                        assertHealthy();

                        // Delete the Student profile.
                        const deletedStudent = await Student.deleteOne(
                            {
                                _id: studentId,
                            },
                            {
                                session: mongoSession,
                            }
                        );

                        if (deletedStudent.deletedCount !== 1) {
                            throw new Error(
                                "STUDENT_PROFILE_DELETION_FAILED"
                            );
                        }

                        assertHealthy();

                        // Complete the Student guard in the same transaction.
                        const completedGuard =
                            await StudentDeletionGuard.updateOne(
                                {
                                    student: studentId,
                                    deletionRequest: deletionRequestId,
                                    deletionStatus: "cleaning",
                                    cleanupLeaseToken:
                                        studentCleanupLeaseToken,
                                    cleanupLeaseUntil: {
                                        $gt: new Date(),
                                    },
                                },
                                {
                                    $set: {
                                        deletionStatus: "completed",
                                        deletionCompletedAt: new Date(),
                                        cleanupLeaseToken: null,
                                        cleanupLeaseUntil: null,
                                    },
                                },
                                {
                                    session: mongoSession,
                                }
                            );

                        if (completedGuard.matchedCount !== 1) {
                            throw new Error(
                                "CLEANUP_COMPLETION_REJECTED"
                            );
                        }

                        assertHealthy();
                    },
                    {
                        readPreference: "primary",
                        readConcern: {
                            level: "snapshot",
                        },
                        writeConcern: {
                            w: "majority",
                        },
                    }
                );

                // The Student cleanup transaction has committed successfully.
                studentCleanupCommitted = true;
            } finally {
                await mongoSession.endSession();
            }
        } finally {
            // Do not resume the Student heartbeat after successful commit.
            // Its guard is completed, so another heartbeat would incorrectly
            // report lease loss against the completed guard.
            //
            // If the transaction did not commit, resume the Student heartbeat
            // so its still-active cleanup lease can continue to be renewed.
            if (
                studentHeartbeatPaused &&
                !studentCleanupCommitted
            ) {
                studentHeartbeat.resume();
            }

            // The account-request lease remains active and must always resume.
            if (requestHeartbeatPaused) {
                requestHeartbeat.resume();
            }
        }

        assertHealthy();

        // Verify ownership and immediately renew the request lease
        // after the Student cleanup transaction has committed.
        await renewAccountDeletionCleanupLease({
            requestId,
            cleanupLeaseToken,
            cleanupLeaseDurationMs: CLEANUP_LEASE_DURATION_MS,
        });

        assertHealthy();

        return {
            completed: true,
            alreadyCompleted: false,
        };
    } finally {
        // Stop the Student heartbeat before releasing its lease.
        await studentHeartbeat.stop();

        // Release the cleanup lease when the Student cleanup transaction did not commit.
        if (!studentCleanupCommitted) {
            try {
                await releaseStudentDeletionCleanup({
                    studentId,
                    deletionRequestId,
                    cleanupLeaseToken: studentCleanupLeaseToken,
                });
            } catch (releaseError) {
                // Preserve the original cleanup error.
                // The lease can expire naturally if release fails.
                console.error(
                    "Student cleanup lease release failed:",
                    releaseError.message
                );
            }
        }
    }
}

// Validate remaining User accounts and distinguish completed deletions
// from accounts that are unexpectedly missing.
async function getValidatedDeletionUsers(request, expectedUserIds) {
    const completedUserIds = getCompletedProgressIds(
        request.cleanupProgress?.completedUserIds,
        expectedUserIds,
        "DELETION_USER_PROGRESS_INVALID"
    );

    const users = await User.find({
        _id: { $in: request.affectedUserIds },
    })
        .select("_id role status mobileNumber")
        .lean();

    const usersById = new Map(
        users.map((user) => [user._id.toString(), user])
    );

    const requestedById = request.requestedBy.toString();
    const remainingUsers = [];

    for (const userId of expectedUserIds) {
        const user = usersById.get(userId);
        const wasCompleted = completedUserIds.has(userId);

        // A completed account must no longer exist.
        if (wasCompleted) {
            if (user) {
                throw new Error("COMPLETED_USER_STILL_EXISTS");
            }

            continue;
        }

        // A missing account without completed progress is inconsistent.
        if (!user) {
            throw new Error("DELETION_AFFECTED_ACCOUNT_MISSING");
        }

        const expectedRole =
            userId === requestedById
                ? request.deletionType
                : "student";

        if (
            user.role !== expectedRole ||
            user.status !== "deletionPending" ||
            typeof user.mobileNumber !== "string" ||
            !user.mobileNumber.trim()
        ) {
            throw new Error("DELETION_AFFECTED_ACCOUNT_MISMATCH");
        }

        remainingUsers.push(user);
    }

    return remainingUsers;
}

// Remove one affected Parent or Student account.
// User deletion and completedUserIds progress are atomic.
async function cleanupOneUserAccount({
    user,
    requestId,
    cleanupLeaseToken,
    requestHeartbeat,
}) {
    requestHeartbeat.assertHealthy();

    // Pause the heartbeat because this transaction writes to the
    // same AccountDeletionRequest document.
    await requestHeartbeat.pause();

    try {
        const mongoSession = await mongoose.startSession();

        try {
            await mongoSession.withTransaction(
                async () => {
                    requestHeartbeat.assertHealthy();

                    const now = new Date();

                    // Fence and renew the account-request lease.
                    const requestFence =
                        await AccountDeletionRequest.updateOne(
                            {
                                _id: requestId,
                                status: "processing",
                                cleanupLeaseToken,
                                cleanupLeaseExpiresAt: {
                                    $gt: now,
                                },
                            },
                            {
                                $addToSet: {
                                    "cleanupProgress.completedUserIds":
                                        user._id,
                                },
                                $set: {
                                    "cleanupProgress.lastUserCompletedAt":
                                        now,
                                    cleanupLeaseExpiresAt: new Date(
                                        now.getTime() +
                                        CLEANUP_LEASE_DURATION_MS
                                    ),
                                },
                            },
                            {
                                session: mongoSession,
                            }
                        );

                    if (requestFence.matchedCount !== 1) {
                        throw new Error(
                            "ACCOUNT_DELETION_CLEANUP_LEASE_LOST"
                        );
                    }

                    requestHeartbeat.assertHealthy();

                    // Recheck the account inside the transaction.
                    const currentUser = await User.findOne({
                        _id: user._id,
                        role: user.role,
                        status: "deletionPending",
                    })
                        .select("_id role mobileNumber")
                        .session(mongoSession)
                        .lean();

                    if (!currentUser || !currentUser.mobileNumber) {
                        throw new Error(
                            "DELETION_AFFECTED_ACCOUNT_MISMATCH"
                        );
                    }

                    requestHeartbeat.assertHealthy();

                    // Delete only account-deletion OTP records.
                    await OTP.deleteMany(
                        {
                            mobile: currentUser.mobileNumber,
                            purpose: "accountDeletion",
                        },
                        { session: mongoSession }
                    );

                    // Confirmation already revoked these sessions.
                    await Session.deleteMany(
                        { user: currentUser._id },
                        { session: mongoSession }
                    );

                    // Family belongs to the Parent account, not an individual Student.
                    // Delete the shared Family record only during Parent account deletion.
                    if (currentUser.role === "parent") {
                        await Family.deleteOne(
                            { parentUser: currentUser._id },
                            { session: mongoSession }
                        );
                    }

                    // The lock must belong to this exact deletion request.

                    // The lock must belong to this exact deletion request.
                    const deletedLock =
                        await AccountDeletionLock.deleteOne(
                            {
                                user: currentUser._id,
                                deletionRequest: requestId,
                            },
                            { session: mongoSession }
                        );

                    if (deletedLock.deletedCount !== 1) {
                        throw new Error(
                            "ACCOUNT_DELETION_LOCK_MISMATCH"
                        );
                    }

                    requestHeartbeat.assertHealthy();

                    // Delete only the expected Parent or Student account.
                    const deletedUser = await User.deleteOne(
                        {
                            _id: currentUser._id,
                            role: currentUser.role,
                            status: "deletionPending",
                        },
                        { session: mongoSession }
                    );

                    if (deletedUser.deletedCount !== 1) {
                        throw new Error(
                            "DELETION_AFFECTED_ACCOUNT_MISMATCH"
                        );
                    }

                    requestHeartbeat.assertHealthy();
                },
                {
                    readPreference: "primary",
                    readConcern: { level: "snapshot" },
                    writeConcern: { w: "majority" },
                }
            );
        } finally {
            await mongoSession.endSession();
        }
    } finally {
        requestHeartbeat.resume();
    }

    // Verify ownership and immediately renew the request lease
    // after the User deletion transaction has committed.
    requestHeartbeat.assertHealthy();

    await renewAccountDeletionCleanupLease({
        requestId,
        cleanupLeaseToken,
        cleanupLeaseDurationMs: CLEANUP_LEASE_DURATION_MS,
    });

    requestHeartbeat.assertHealthy();
}

// Process one confirmed or retryable account-deletion request.
// This function is not connected to the scheduler.
export async function processNextAccountDeletionRequest({
    requestId: requestedRequestId = null,
} = {}) {
    assertAccountDeletionTestEnvironment();

    const claimed = await claimAccountDeletionCleanup({
        requestId: requestedRequestId,
    });

    if (!claimed) {
        return {
            processed: false,
            reason: "NO_PENDING_CLEANUP_REQUEST",
        };
    }

    const { request, cleanupLeaseToken } = claimed;
    const requestId = request._id;

    const requestHeartbeat =
        startAccountDeletionRequestLeaseHeartbeat({
            requestId,
            cleanupLeaseToken,
        });

    try {
        requestHeartbeat.assertHealthy();

        // Validate request IDs before performing any cleanup.
        const { userIds, studentIds } =
            validateDeletionRequestLists(request);
        // Validate completed User progress before checking account locks.
        const completedUserIds = getCompletedProgressIds(
            request.cleanupProgress?.completedUserIds,
            userIds,
            "DELETION_USER_PROGRESS_INVALID"
        );

        // Every account still awaiting deletion must have its own
        // lock belonging to this exact deletion request.
        await validateAccountDeletionLocks({
            requestId,
            userIds,
            completedUserIds,
        });

        // Validate existing Student progress, but process every Student ID.
        // The Student guard makes already-completed cleanup idempotent.
        getCompletedProgressIds(
            request.cleanupProgress?.completedStudentIds,
            studentIds,
            "DELETION_STUDENT_PROGRESS_INVALID"
        );

        for (const studentId of studentIds) {
            requestHeartbeat.assertHealthy();

            await cleanupStudentAccountData({
                studentId,
                deletionRequestId: requestId,
                requestId,
                cleanupLeaseToken,
                requestSignal: requestHeartbeat.signal,
                requestHeartbeat,
            });

            requestHeartbeat.assertHealthy();
        }

        // Re-read the request and verify every Student is complete.
        const refreshedRequest = await AccountDeletionRequest.findOne({
            _id: requestId,
            status: "processing",
            cleanupLeaseToken,
            cleanupLeaseExpiresAt: { $gt: new Date() },
        })
            .select(
                "requestedBy deletionType affectedUserIds affectedStudentIds cleanupProgress"
            )
            .lean();

        if (!refreshedRequest) {
            throw new Error(
                "ACCOUNT_DELETION_CLEANUP_LEASE_LOST"
            );
        }

        const refreshedLists =
            validateDeletionRequestLists(refreshedRequest);

        if (
            refreshedLists.userIds.length !== userIds.length ||
            refreshedLists.userIds.some((id) => !userIds.includes(id)) ||
            refreshedLists.studentIds.length !== studentIds.length ||
            refreshedLists.studentIds.some((id) => !studentIds.includes(id))
        ) {
            throw new Error("DELETION_REQUEST_LIST_CHANGED");
        }

        const completedStudents = getCompletedProgressIds(
            refreshedRequest.cleanupProgress?.completedStudentIds,
            refreshedLists.studentIds,
            "DELETION_STUDENT_PROGRESS_INVALID"
        );

        for (const studentId of refreshedLists.studentIds) {
            if (!completedStudents.has(studentId)) {
                throw new Error("STUDENT_CLEANUP_INCOMPLETE");
            }
        }

        requestHeartbeat.assertHealthy();

        // Validate every remaining account before deleting any User record.
        const users = await getValidatedDeletionUsers(
            refreshedRequest,
            userIds
        );

        for (const user of users) {
            requestHeartbeat.assertHealthy();

            await cleanupOneUserAccount({
                user,
                requestId,
                cleanupLeaseToken,
                requestHeartbeat,
            });
        }

        requestHeartbeat.assertHealthy();

        // Verify all User and Student progress before final completion.
        const finalRequest = await AccountDeletionRequest.findOne({
            _id: requestId,
            status: "processing",
            cleanupLeaseToken,
            cleanupLeaseExpiresAt: { $gt: new Date() },
        })
            .select(
                "affectedUserIds affectedStudentIds cleanupProgress"
            )
            .lean();

        if (!finalRequest) {
            throw new Error(
                "ACCOUNT_DELETION_CLEANUP_LEASE_LOST"
            );
        }

        const finalUserIds = validateIdList(
            finalRequest.affectedUserIds,
            "DELETION_REQUEST_ACCOUNT_LIST_INVALID"
        );

        const finalStudentIds = validateIdList(
            finalRequest.affectedStudentIds,
            "DELETION_AFFECTED_STUDENT_LIST_INVALID",
            { allowEmpty: request.deletionType === "parent" }
        );

        if (
            finalUserIds.length !== userIds.length ||
            finalUserIds.some((id) => !userIds.includes(id)) ||
            finalStudentIds.length !== studentIds.length ||
            finalStudentIds.some((id) => !studentIds.includes(id))
        ) {
            throw new Error("DELETION_REQUEST_LIST_CHANGED");
        }

        const finalCompletedUsers = getCompletedProgressIds(
            finalRequest.cleanupProgress?.completedUserIds,
            userIds,
            "DELETION_USER_PROGRESS_INVALID"
        );

        const finalCompletedStudents = getCompletedProgressIds(
            finalRequest.cleanupProgress?.completedStudentIds,
            studentIds,
            "DELETION_STUDENT_PROGRESS_INVALID"
        );

        for (const userId of userIds) {
            if (!finalCompletedUsers.has(userId)) {
                throw new Error("USER_CLEANUP_INCOMPLETE");
            }
        }

        for (const studentId of studentIds) {
            if (!finalCompletedStudents.has(studentId)) {
                throw new Error("STUDENT_CLEANUP_INCOMPLETE");
            }
        }

        requestHeartbeat.assertHealthy();

        // Final completion is conditional on still owning the request lease.

        // Pause heartbeat and wait for any in-flight renewal.
        // The outer finally block will stop the heartbeat.
        await requestHeartbeat.pause();

        // Final completion is conditional on still owning the request lease.
        const completion = await AccountDeletionRequest.updateOne(
            {
                _id: requestId,
                status: "processing",
                cleanupLeaseToken,
                cleanupLeaseExpiresAt: { $gt: new Date() },
            },
            {
                $set: {
                    status: "completed",
                    completedAt: new Date(),
                    lastError: null,
                    cleanupLeaseToken: null,
                    cleanupLeaseExpiresAt: null,
                },
            }
        );

        if (completion.matchedCount !== 1) {
            throw new Error(
                "ACCOUNT_DELETION_CLEANUP_LEASE_LOST"
            );
        }


        return {
            processed: true,
            requestId,
            status: "completed",
        };
    } catch (error) {
        try {
            await releaseAccountDeletionCleanupLease({
                requestId,
                cleanupLeaseToken,
                error,
            });
        } catch (releaseError) {
            // The lease may already have expired or been claimed elsewhere.
            // Preserve the original cleanup error for diagnosis.
            if (
                releaseError.message !==
                "ACCOUNT_DELETION_CLEANUP_LEASE_LOST"
            ) {
                console.error(
                    "Account deletion lease release failed:",
                    releaseError.message
                );
            }
        }

        throw error;
    } finally {
        await requestHeartbeat.stop();
    }
}
