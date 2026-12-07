
import { randomUUID } from "node:crypto";
import mongoose from "mongoose";

import StudentDocument from "./studentDocumentModel.mjs";
import StudentDocumentUploadAttempt from "./studentDocumentUploadAttemptModel.mjs";

import {
    checkOriginalDocument,
    deleteDocumentAsset,
} from "../../services/storages/studentDocumentStorageService.mjs";

const recoveryLeaseDurationMs = 5 * 60 * 1000;
const recoveryRetryDelayMs = 5 * 60 * 1000;
const defaultBatchSize = 20;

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
        },
        update
    );
}

async function markAttemptCompleted(
    attempt,
    recoveryToken,
    document
) {
    // Never link a document belonging to another upload attempt.
    if (
        String(document.uploadAttempt) !==
        String(attempt._id)
    ) {
        throw new Error(
            "Document upload attempt does not match the recovery attempt."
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
    recoveryToken
) {
    const existingDocument =
        await findDocumentByUploadAttempt(attempt._id);

    if (existingDocument) {
        await markAttemptCompleted(
            attempt,
            recoveryToken,
            existingDocument
        );

        return "reconciled";
    }

    // A matching storage key with a different upload attempt
    // is a conflict, not a valid document to reconcile.
    const storageKeyConflict =
        await findDocumentByStorageKey(
            attempt.originalStorageKey
        );

    if (storageKeyConflict) {
        return await markAttemptFailed(
            attempt,
            recoveryToken,
            "The storage key is already referenced by a different student document. The S3 object was preserved for investigation."
        );
    }

    const session = await mongoose.startSession();

    let restoredDocument;

    try {
        await session.withTransaction(async () => {
            const existingDocumentInTransaction =
                await StudentDocument.findOne({
                    uploadAttempt: attempt._id,
                }).session(session);

            if (existingDocumentInTransaction) {
                restoredDocument =
                    existingDocumentInTransaction;

                const updateResult =
                    await StudentDocumentUploadAttempt.updateOne(
                        {
                            _id: attempt._id,
                            status: "recovering",
                            recoveryLeaseToken: recoveryToken,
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

                if (updateResult.modifiedCount !== 1) {
                    throw new Error(
                        "Recovery lease was lost before completion."
                    );
                }

                return;
            }

            // Recheck the storage key inside the transaction
            // before creating a restored document.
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

            restoredDocument = createdDocument;

            const updateResult =
                await StudentDocumentUploadAttempt.updateOne(
                    {
                        _id: attempt._id,
                        status: "recovering",
                        recoveryLeaseToken: recoveryToken,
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

            if (updateResult.modifiedCount !== 1) {
                throw new Error(
                    "Recovery lease was lost before completion."
                );
            }
        });
    } finally {
        await session.endSession();
    }

    return "restored";
}

async function safelyCleanOrphanedObject(
    attempt,
    recoveryToken
) {
    // First check whether this exact upload attempt already
    // has a document. If so, reconcile instead of deleting.
    const existingDocument =
        await findDocumentByUploadAttempt(attempt._id);

    if (existingDocument) {
        await markAttemptCompleted(
            attempt,
            recoveryToken,
            existingDocument
        );

        return "reconciled";
    }

    // Never delete an S3 object referenced by another document.
    const storageKeyConflict =
        await findDocumentByStorageKey(
            attempt.originalStorageKey
        );

    if (storageKeyConflict) {
        return await markAttemptFailed(
            attempt,
            recoveryToken,
            "The storage key is already referenced by a different student document. The S3 object was preserved and not deleted."
        );
    }

    // This function is called only for explicitly cleanupPending attempts.
    // S3 deletion is idempotent, so retrying after an interruption is safe.
    await deleteDocumentAsset({
        storageKey: attempt.originalStorageKey,
    });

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
}

async function processRecoveryAttempt(attempt) {
    const recoveryToken = randomUUID();

    const now = new Date();

    // Remember whether this was an explicitly requested cleanup.
    // The claimed database status changes to "recovering".
    const isCleanupAttempt =
        attempt.status === "cleanupPending";

    const claimedAttempt =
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

    try {
        // Reconcile only by the exact upload attempt.
        const existingDocument =
            await findDocumentByUploadAttempt(
                claimedAttempt._id
            );

        if (existingDocument) {
            await markAttemptCompleted(
                claimedAttempt,
                recoveryToken,
                existingDocument
            );

            return "reconciled";
        }

        // A different document using this storage key is a conflict.
        // Preserve the S3 object and do not link it to this attempt.
        const storageKeyConflict =
            await findDocumentByStorageKey(
                claimedAttempt.originalStorageKey
            );

        if (storageKeyConflict) {
            return await markAttemptFailed(
                claimedAttempt,
                recoveryToken,
                "The storage key is already referenced by a different student document. The S3 object was preserved for investigation."
            );
        }

        // Cleanup is allowed only when explicitly requested.
        if (isCleanupAttempt) {
            return await safelyCleanOrphanedObject(
                claimedAttempt,
                recoveryToken
            );
        }

        const storageResult =
            await checkOriginalDocument({
                storageKey: claimedAttempt.originalStorageKey,
            });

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
            // Preserve the S3 object for investigation.
            // Metadata mismatch alone never authorizes deletion.
            return await markAttemptFailed(
                claimedAttempt,
                recoveryToken,
                "Stored file metadata does not match the upload attempt. The S3 object was preserved for investigation."
            );
        }

        return await restoreStudentDocument(
            claimedAttempt,
            recoveryToken
        );
    } catch (error) {
        // A storage-key conflict discovered during the transaction
        // must not be retried as an ordinary upload interruption.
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

        await releaseAttemptForRetry(
            claimedAttempt,
            recoveryToken,
            error,
            isCleanupAttempt ? "cleanupPending" : "recovering"
        );

        return "retry";
    }
}

export async function runStudentDocumentRecovery({
    batchSize = defaultBatchSize,
} = {}) {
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

            const result =
                await processRecoveryAttempt(attempt);

            summary[result] += 1;
        }

        return summary;
    } finally {
        recoveryInProgress = false;
    }
}
