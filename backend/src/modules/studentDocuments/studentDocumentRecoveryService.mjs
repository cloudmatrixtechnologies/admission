import { randomUUID } from "node:crypto";
import mongoose from "mongoose";

import StudentDocument from "./studentDocumentModel.mjs";
import StudentDocumentUploadAttempt from "./studentDocumentUploadAttemptModel.mjs";

import {
    checkOriginalDocument,
    deleteDocumentAsset,
} from "../../services/storages/studentDocumentStorageService.mjs";

import {
    acquireStudentOperationLease,
    startStudentOperationLeaseHeartbeat,
    commitStudentOperation,
    releaseStudentOperationLease,
} from "../accountDeletion/studentDeletionGuardService.mjs";

const recoveryLeaseDurationMs = 5 * 60 * 1000;
const recoveryRetryDelayMs = 5 * 60 * 1000;
const defaultBatchSize = 20;
const maximumBatchSize = 100;
const recoveryHeartbeatIntervalMs = 60 * 1000;

const recoveryResultTypes = [
    "restored",
    "reconciled",
    "cleaned",
    "failed",
    "retry",
    "skipped",
];

const recoverableStatuses = [
    "uploading",
    "originalUploaded",
    "recovering",
    "cleanupPending",
];

let recoveryInProgress = false;

function getErrorMessage(error) {
    return String(error?.message || "Unknown recovery error").slice(
        0,
        500
    );
}

function validateStudentDocumentStorageKey(
    storageKey,
    studentId
) {
    if (
        typeof storageKey !== "string" ||
        !storageKey.trim()
    ) {
        return false;
    }

    const expectedPrefix =
        `originals/student-${studentId}-`;

    if (!storageKey.startsWith(expectedPrefix)) {
        return false;
    }

    const remainingKey =
        storageKey.slice(expectedPrefix.length);

    return remainingKey.length > 0;
}

function validateExistingDocument(attempt, document) {
    const educationRecordMatches =
        attempt.educationRecordId == null &&
        document.educationRecordId == null
            ? true
            : attempt.educationRecordId != null &&
              document.educationRecordId != null &&
              String(attempt.educationRecordId) ===
                  String(document.educationRecordId);

    return (
        String(document.uploadAttempt) === String(attempt._id) &&
        String(document.student) === String(attempt.student) &&
        String(document.uploadedBy) === String(attempt.uploadedBy) &&
        educationRecordMatches &&
        document.documentType === attempt.documentType &&
        document.originalFileName === attempt.originalFileName &&
        document.originalFormat === attempt.originalFormat &&
        document.originalMimeType === attempt.originalMimeType &&
        document.originalStorageKey === attempt.originalStorageKey &&
        document.originalBytes === attempt.originalBytes &&
        document.storageProvider === attempt.storageProvider
    );
}
function startRecoveryAttemptLeaseHeartbeat({
    attemptId,
    recoveryToken,
}) {
    let timer = null;
    let heartbeatTask = null;
    let leaseLost = false;
    let stopped = false;

    const controller = new AbortController();

    function markLeaseLost(reason) {
        if (leaseLost) {
            return;
        }

        leaseLost = true;

        controller.abort(
            reason ||
            new Error("Recovery attempt lease was lost.")
        );
    }

    async function renewLease() {
        if (stopped || leaseLost) {
            return;
        }

        const now = new Date();

        const updateResult =
            await StudentDocumentUploadAttempt.updateOne(
                {
                    _id: attemptId,
                    status: "recovering",
                    recoveryLeaseToken: recoveryToken,
                    recoveryLeaseUntil: { $gt: now },
                },
                {
                    $set: {
                        recoveryLeaseUntil: new Date(
                            now.getTime() + recoveryLeaseDurationMs
                        ),
                    },
                }
            );

        if (updateResult.modifiedCount !== 1) {
            markLeaseLost();
        }
    }

    timer = setInterval(() => {
        if (stopped || heartbeatTask || leaseLost) {
            return;
        }

        heartbeatTask = renewLease()
            .catch((error) => {
                markLeaseLost(error);
            })
            .finally(() => {
                heartbeatTask = null;
            });
    }, recoveryHeartbeatIntervalMs);

    return {
        signal: controller.signal,

        get hasLostLease() {
            return leaseLost;
        },

        throwIfLeaseLost() {
            if (leaseLost) {
                throw new Error(
                    "Recovery attempt lease was lost."
                );
            }
        },

        async stop() {
            stopped = true;

            if (timer) {
                clearInterval(timer);
                timer = null;
            }

            if (heartbeatTask) {
                await heartbeatTask;
            }

            return {
                stopped: true,
                leaseLost,
            };
        },
    };
}

async function updateAttemptWithRecoveryToken(
    attemptId,
    recoveryToken,
    update
) {
    return StudentDocumentUploadAttempt.updateOne(
        {
            _id: attemptId,
            status: "recovering",
            recoveryLeaseToken: recoveryToken,
            recoveryLeaseUntil: {
                $gt: new Date(),
            },
        },
        update
    );
}

async function markAttemptCompleted(
    attempt,
    recoveryToken,
    document
) {
    if (!validateExistingDocument(attempt, document)) {
        throw new Error(
            "Existing student document does not match its upload attempt."
        );
    }

    const updateResult =
        await updateAttemptWithRecoveryToken(
            attempt._id,
            recoveryToken,
            {
                $set: {
                    status: "completed",
                    studentDocument: document._id,
                    recoveryLeaseUntil: null,
                    recoveryLeaseToken: null,
                    lastError: null,
                },
            }
        );

    if (updateResult.modifiedCount !== 1) {
        throw new Error(
            "Recovery lease was lost before completion."
        );
    }
}

async function markAttemptFailed(
    attempt,
    recoveryToken,
    errorMessage
) {
    const updateResult =
        await updateAttemptWithRecoveryToken(
            attempt._id,
            recoveryToken,
            {
                $set: {
                    status: "failed",
                    recoveryLeaseUntil: null,
                    recoveryLeaseToken: null,
                    lastError: errorMessage,
                },
            }
        );

    return updateResult.modifiedCount === 1
        ? "failed"
        : "skipped";
}

async function findDocumentByUploadAttempt(attemptId) {
    return StudentDocument.findOne({
        uploadAttempt: attemptId,
    });
}

async function findDocumentByStorageKey(storageKey) {
    return StudentDocument.findOne({
        originalStorageKey: storageKey,
    });
}


async function restoreStudentDocument(
    attempt,
    recoveryToken,
    studentOperationId,
    studentOperationHeartbeat,
    recoveryAttemptHeartbeat
) {
    recoveryAttemptHeartbeat.throwIfLeaseLost();

    const existingDocument =
        await findDocumentByUploadAttempt(attempt._id);

    recoveryAttemptHeartbeat.throwIfLeaseLost();

    if (existingDocument) {
        if (!validateExistingDocument(attempt, existingDocument)) {
            return await markAttemptFailed(
                attempt,
                recoveryToken,
                "Existing student document does not match its upload attempt. The S3 object was preserved for investigation."
            );
        }

        await markAttemptCompleted(
            attempt,
            recoveryToken,
            existingDocument
        );

        return "reconciled";
    }

    const storageKeyConflict =
        await findDocumentByStorageKey(
            attempt.originalStorageKey
        );

    recoveryAttemptHeartbeat.throwIfLeaseLost();

    if (storageKeyConflict) {
        return await markAttemptFailed(
            attempt,
            recoveryToken,
            "The storage key is already referenced by a different student document. The S3 object was preserved for investigation."
        );
    }

    // Stop the Student operation heartbeat first.
    const studentHeartbeatResult =
        await studentOperationHeartbeat.stop();

    if (studentHeartbeatResult.leaseLost) {
        studentOperationHeartbeat.throwIfLeaseLost();
    }

    // Stop and await the recovery-attempt heartbeat.
    const recoveryHeartbeatResult =
        await recoveryAttemptHeartbeat.stop();

    if (recoveryHeartbeatResult.leaseLost) {
        recoveryAttemptHeartbeat.throwIfLeaseLost();
    }

    // Renew the recovery-attempt lease immediately before
    // starting the MongoDB transaction.
    const renewalTime = new Date();

    const renewalResult =
        await updateAttemptWithRecoveryToken(
            attempt._id,
            recoveryToken,
            {
                $set: {
                    recoveryLeaseUntil: new Date(
                        renewalTime.getTime() +
                        recoveryLeaseDurationMs
                    ),
                },
            }
        );

    if (renewalResult.modifiedCount !== 1) {
        throw new Error(
            "Recovery lease was lost before document restoration."
        );
    }

    const session = await mongoose.startSession();

    let recoveryResult = "restored";

    try {
        await session.withTransaction(async () => {
            const existingDocumentInTransaction =
                await StudentDocument.findOne({
                    uploadAttempt: attempt._id,
                }).session(session);

            if (existingDocumentInTransaction) {
                if (
                    !validateExistingDocument(
                        attempt,
                        existingDocumentInTransaction
                    )
                ) {
                    const failureUpdate =
                        await StudentDocumentUploadAttempt.updateOne(
                            {
                                _id: attempt._id,
                                status: "recovering",
                                recoveryLeaseToken: recoveryToken,
                                recoveryLeaseUntil: {
                                    $gt: new Date(),
                                },
                            },
                            {
                                $set: {
                                    status: "failed",
                                    recoveryLeaseUntil: null,
                                    recoveryLeaseToken: null,
                                    lastError:
                                        "Existing student document does not match its upload attempt. The S3 object was preserved for investigation.",
                                },
                            },
                            { session }
                        );

                    if (failureUpdate.modifiedCount !== 1) {
                        throw new Error(
                            "Recovery lease was lost while recording an integrity conflict."
                        );
                    }

                    recoveryResult = "failed";
                    return;
                }

                await commitStudentOperation({
                    studentId: attempt.student,
                    operationId: studentOperationId,
                    session,
                });

                const completionUpdate =
                    await StudentDocumentUploadAttempt.updateOne(
                        {
                            _id: attempt._id,
                            status: "recovering",
                            recoveryLeaseToken: recoveryToken,
                            recoveryLeaseUntil: {
                                $gt: new Date(),
                            },
                        },
                        {
                            $set: {
                                status: "completed",
                                studentDocument:
                                    existingDocumentInTransaction._id,
                                recoveryLeaseUntil: null,
                                recoveryLeaseToken: null,
                                lastError: null,
                            },
                        },
                        { session }
                    );

                if (completionUpdate.modifiedCount !== 1) {
                    throw new Error(
                        "Recovery lease was lost before completion."
                    );
                }

                recoveryResult = "reconciled";
                return;
            }

            const storageKeyConflictInTransaction =
                await StudentDocument.findOne({
                    originalStorageKey:
                        attempt.originalStorageKey,
                }).session(session);

            if (storageKeyConflictInTransaction) {
                throw new Error(
                    "The storage key is already referenced by another student document."
                );
            }

            await commitStudentOperation({
                studentId: attempt.student,
                operationId: studentOperationId,
                session,
            });

            const [createdDocument] =
                await StudentDocument.create(
                    [
                        {
                            student: attempt.student,
                            uploadedBy: attempt.uploadedBy,
                            uploadAttempt: attempt._id,
                            educationRecordId:
                                attempt.educationRecordId,
                            documentType: attempt.documentType,
                            originalFileName:
                                attempt.originalFileName,
                            originalFormat:
                                attempt.originalFormat,
                            originalMimeType:
                                attempt.originalMimeType,
                            originalStorageKey:
                                attempt.originalStorageKey,
                            originalBytes:
                                attempt.originalBytes,
                            storageProvider:
                                attempt.storageProvider,
                            status: "active",
                        },
                    ],
                    { session }
                );

            const completionUpdate =
                await StudentDocumentUploadAttempt.updateOne(
                    {
                        _id: attempt._id,
                        status: "recovering",
                        recoveryLeaseToken: recoveryToken,
                        recoveryLeaseUntil: {
                            $gt: new Date(),
                        },
                    },
                    {
                        $set: {
                            status: "completed",
                            studentDocument: createdDocument._id,
                            recoveryLeaseUntil: null,
                            recoveryLeaseToken: null,
                            lastError: null,
                        },
                    },
                    { session }
                );

            if (completionUpdate.modifiedCount !== 1) {
                throw new Error(
                    "Recovery lease was lost before completion."
                );
            }
        });
    } finally {
        await session.endSession();
    }

    return recoveryResult;
}


async function safelyCleanOrphanedObject(
    attempt,
    recoveryToken,
    recoveryAttemptHeartbeat
) {
    recoveryAttemptHeartbeat.throwIfLeaseLost();

    const existingDocument =
        await findDocumentByUploadAttempt(attempt._id);

    recoveryAttemptHeartbeat.throwIfLeaseLost();

    if (existingDocument) {
        if (!validateExistingDocument(attempt, existingDocument)) {
            return await markAttemptFailed(
                attempt,
                recoveryToken,
                "Existing student document does not match its upload attempt. The S3 object was preserved and not deleted."
            );
        }

        await markAttemptCompleted(
            attempt,
            recoveryToken,
            existingDocument
        );

        return "reconciled";
    }

    const storageKeyConflict =
        await findDocumentByStorageKey(
            attempt.originalStorageKey
        );

    recoveryAttemptHeartbeat.throwIfLeaseLost();

    if (storageKeyConflict) {
        return await markAttemptFailed(
            attempt,
            recoveryToken,
            "The storage key is already referenced by a different student document. The S3 object was preserved and not deleted."
        );
    }

    // Do not perform the destructive S3 operation after lease loss.
    recoveryAttemptHeartbeat.throwIfLeaseLost();

    await deleteDocumentAsset({
        storageKey: attempt.originalStorageKey,
        signal: recoveryAttemptHeartbeat.signal,
    });

    recoveryAttemptHeartbeat.throwIfLeaseLost();

    const updateResult =
        await updateAttemptWithRecoveryToken(
            attempt._id,
            recoveryToken,
            {
                $set: {
                    status: "cleaned",
                    studentDocument: null,
                    recoveryLeaseUntil: null,
                    recoveryLeaseToken: null,
                    lastError: null,
                },
                $inc: {
                    cleanupAttempts: 1,
                },
                $currentDate: {
                    lastCleanupAttemptAt: true,
                },
            }
        );

    if (updateResult.modifiedCount !== 1) {
        throw new Error(
            "Recovery lease was lost during cleanup."
        );
    }

    return "cleaned";
}

async function releaseAttemptForRetry(
    attempt,
    recoveryToken,
    error,
    retryStatus = "recovering"
) {
    const updateResult =
        await updateAttemptWithRecoveryToken(
            attempt._id,
            recoveryToken,
            {
                $set: {
                    status: retryStatus,
                    recoveryLeaseUntil: new Date(
                        Date.now() + recoveryRetryDelayMs
                    ),
                    recoveryLeaseToken: null,
                    lastError: getErrorMessage(error),
                },
            }
        );

    return updateResult.modifiedCount === 1;
}

async function processRecoveryAttempt(attempt) {
    const recoveryToken = randomUUID();
    const now = new Date();

    const isCleanupAttempt =
        attempt.status === "cleanupPending";

    let studentOperationLease = null;
    let studentOperationHeartbeat = null;
    let recoveryAttemptHeartbeat = null;
    let claimedAttempt = null;

    try {
        studentOperationLease =
            await acquireStudentOperationLease({
                studentId: attempt.student,
                operationType: "documentRecovery",
            });

        studentOperationHeartbeat =
            startStudentOperationLeaseHeartbeat({
                studentId: attempt.student,
                operationId: studentOperationLease.operationId,
            });

        studentOperationHeartbeat.throwIfLeaseLost();

        claimedAttempt =
            await StudentDocumentUploadAttempt.findOneAndUpdate(
                {
                    _id: attempt._id,
                    status: attempt.status,
                    $or: [
                        { recoveryLeaseUntil: null },
                        { recoveryLeaseUntil: { $lte: now } },
                    ],
                },
                {
                    $set: {
                        status: "recovering",
                        recoveryLeaseToken: recoveryToken,
                        recoveryLeaseUntil: new Date(
                            now.getTime() + recoveryLeaseDurationMs
                        ),
                        lastRecoveryAttemptAt: now,
                    },
                    $inc: {
                        recoveryAttempts: 1,
                    },
                },
                {
                    returnDocument: "after",
                }
            );

        if (!claimedAttempt) {
            return "skipped";
        }

        recoveryAttemptHeartbeat =
            startRecoveryAttemptLeaseHeartbeat({
                attemptId: claimedAttempt._id,
                recoveryToken,
            });

        recoveryAttemptHeartbeat.throwIfLeaseLost();

        // Never access an S3 object unless its key belongs to this Student.
        const validStorageKey =
            validateStudentDocumentStorageKey(
                claimedAttempt.originalStorageKey,
                claimedAttempt.student
            );

        if (!validStorageKey) {
            return await markAttemptFailed(
                claimedAttempt,
                recoveryToken,
                "The document storage key does not belong to this Student. The S3 object was preserved for investigation."
            );
        }

        const existingDocument =
            await findDocumentByUploadAttempt(
                claimedAttempt._id
            );

        recoveryAttemptHeartbeat.throwIfLeaseLost();

        if (existingDocument) {
            if (
                !validateExistingDocument(
                    claimedAttempt,
                    existingDocument
                )
            ) {
                return await markAttemptFailed(
                    claimedAttempt,
                    recoveryToken,
                    "Existing student document does not match its upload attempt. The S3 object was preserved for investigation."
                );
            }

            await markAttemptCompleted(
                claimedAttempt,
                recoveryToken,
                existingDocument
            );

            return "reconciled";
        }

        const storageKeyConflict =
            await findDocumentByStorageKey(
                claimedAttempt.originalStorageKey
            );

        recoveryAttemptHeartbeat.throwIfLeaseLost();

        if (storageKeyConflict) {
            return await markAttemptFailed(
                claimedAttempt,
                recoveryToken,
                "The storage key is already referenced by a different student document. The S3 object was preserved for investigation."
            );
        }

        studentOperationHeartbeat.throwIfLeaseLost();

        if (isCleanupAttempt) {
            return await safelyCleanOrphanedObject(
                claimedAttempt,
                recoveryToken,
                recoveryAttemptHeartbeat
            );
        }

        const storageResult =
            await checkOriginalDocument({
                storageKey: claimedAttempt.originalStorageKey,
            });

        recoveryAttemptHeartbeat.throwIfLeaseLost();
        studentOperationHeartbeat.throwIfLeaseLost();

        if (!storageResult.exists) {
            return await markAttemptFailed(
                claimedAttempt,
                recoveryToken,
                "Original file was not found in storage during recovery."
            );
        }

        const metadataMatches =
            storageResult.bytes ===
            claimedAttempt.originalBytes &&
            storageResult.contentType ===
            claimedAttempt.originalMimeType;

        if (!metadataMatches) {
            return await markAttemptFailed(
                claimedAttempt,
                recoveryToken,
                "Stored file metadata does not match the upload attempt. The S3 object was preserved for investigation."
            );
        }

        return await restoreStudentDocument(
            claimedAttempt,
            recoveryToken,
            studentOperationLease.operationId,
            studentOperationHeartbeat,
            recoveryAttemptHeartbeat
        );
    } catch (error) {
        if (!claimedAttempt) {
            if (
                error?.code ===
                "STUDENT_DELETION_IN_PROGRESS"
            ) {
                return "skipped";
            }

            console.error(
                "Student document recovery could not acquire or claim an operation:",
                error
            );

            return "retry";
        }

        if (
            error?.message ===
            "The storage key is already referenced by another student document."
        ) {
            return await markAttemptFailed(
                claimedAttempt,
                recoveryToken,
                "The storage key is already referenced by a different student document. The S3 object was preserved for investigation."
            );
        }

        // Do not let a worker with a lost lease alter another worker's attempt.
        if (recoveryAttemptHeartbeat?.hasLostLease) {
            console.error(
                "Student document recovery lost its attempt lease:",
                error
            );

            return "skipped";
        }

        const retryScheduled = await releaseAttemptForRetry(
            claimedAttempt,
            recoveryToken,
            error,
            isCleanupAttempt ? "cleanupPending" : "recovering"
        );

        return retryScheduled ? "retry" : "skipped";
    } finally {
        try {
            if (recoveryAttemptHeartbeat) {
                await recoveryAttemptHeartbeat.stop();
            }
        } catch (heartbeatError) {
            console.error(
                "Failed to stop recovery-attempt heartbeat:",
                heartbeatError
            );
        }

        try {
            if (studentOperationHeartbeat) {
                await studentOperationHeartbeat.stop();
            }
        } catch (heartbeatError) {
            console.error(
                "Failed to stop student document recovery heartbeat:",
                heartbeatError
            );
        }

        if (studentOperationLease) {
            try {
                await releaseStudentOperationLease({
                    studentId: attempt.student,
                    operationId: studentOperationLease.operationId,
                });
            } catch (releaseError) {
                console.error(
                    "Failed to release student document recovery operation lease:",
                    releaseError
                );
            }
        }
    }
}

export async function runStudentDocumentRecovery({
    batchSize = defaultBatchSize,
} = {}) {
    if (
        !Number.isInteger(batchSize) ||
        batchSize < 1 ||
        batchSize > maximumBatchSize
    ) {
        throw new Error(
            `Invalid recovery batch size. Provide an integer between 1 and ${maximumBatchSize}.`
        );
    }

    if (recoveryInProgress) {
        return {
            skipped: true,
            message: "A recovery run is already in progress.",
        };
    }

    recoveryInProgress = true;

    const summary = {
        checked: 0,
        restored: 0,
        reconciled: 0,
        cleaned: 0,
        failed: 0,
        retry: 0,
        skipped: 0,
    };

    try {
        const now = new Date();

        const attempts =
            await StudentDocumentUploadAttempt.find({
                status: { $in: recoverableStatuses },
                $or: [
                    { recoveryLeaseUntil: null },
                    { recoveryLeaseUntil: { $lte: now } },
                ],
            })
                .sort({ createdAt: 1 })
                .limit(batchSize)
                .lean();

        for (const attempt of attempts) {
            summary.checked += 1;

            let result;

            try {
                result = await processRecoveryAttempt(attempt);
            } catch (error) {
                console.error(
                    "Unexpected error while processing student document recovery attempt:",
                    {
                        attemptId: String(attempt._id),
                        error,
                    }
                );

                // The attempt may still have a valid lease.
                // Do not change its database state without its token.
                // It can be reconsidered after its lease expires.
                result = "retry";
            }

            if (!recoveryResultTypes.includes(result)) {
                console.error(
                    "Student document recovery returned an invalid result:",
                    {
                        attemptId: String(attempt._id),
                        result,
                    }
                );

                result = "skipped";
            }

            summary[result] += 1;
        }

        return summary;
    } finally {
        recoveryInProgress = false;
    }
}