
import mongoose from "mongoose";
import { randomUUID } from "node:crypto";

import Student from "../students/studentModel.mjs";
import StudentDocument from "./studentDocumentModel.mjs";
import StudentDocumentUploadAttempt from "./studentDocumentUploadAttemptModel.mjs";

import {
    uploadOriginalDocument,
} from "../../services/storages/studentDocumentStorageService.mjs";

const recoveryGracePeriodMs = 30 * 60 * 1000;
const recoveryHeartbeatIntervalMs = 5 * 60 * 1000;

const activeUploadStatuses = [
    "uploading",
    "originalUploaded",
];

const allowedMimeTypes = {
    pdf: "application/pdf",
    jpg: "image/jpeg",
    jpeg: "image/jpeg",
    png: "image/png",
    webp: "image/webp",
};

function getSafeFileName(originalName) {
    return (
        originalName
            .replace(/^.*[\\/]/, "")
            .trim()
            .slice(0, 255) || "student-document"
    );
}

function startRecoveryLeaseHeartbeat(
    uploadAttemptId,
    uploadLeaseToken,
    abortController
) {
    let heartbeatInProgress = false;
    let heartbeatTask = Promise.resolve();
    let stopped = false;
    let heartbeatFailure = null;

    const stopTimer = () => {
        stopped = true;
        clearInterval(heartbeatTimer);
    };

    const renewRecoveryLease = async () => {
        if (stopped || heartbeatInProgress) {
            return;
        }

        heartbeatInProgress = true;

        heartbeatTask = (async () => {
            try {
                const updatedAttempt =
                    await StudentDocumentUploadAttempt.findOneAndUpdate(
                        {
                            _id: uploadAttemptId,
                            status: {
                                $in: activeUploadStatuses,
                            },
                            recoveryLeaseToken: uploadLeaseToken,
                        },
                        {
                            $set: {
                                recoveryLeaseUntil: new Date(
                                    Date.now() + recoveryGracePeriodMs
                                ),
                            },
                        },
                        {
                            returnDocument: "after",
                        }
                    );

                if (!updatedAttempt) {
                    const currentAttempt =
                        await StudentDocumentUploadAttempt.findById(
                            uploadAttemptId
                        )
                            .select("status")
                            .lean();

                    if (currentAttempt?.status === "completed") {
                        stopTimer();
                        return;
                    }

                    throw new Error(
                        "STUDENT_DOCUMENT_RECOVERY_LEASE_LOST"
                    );
                }
            } catch (error) {
                heartbeatFailure = new Error(
                    "STUDENT_DOCUMENT_RECOVERY_LEASE_RENEWAL_FAILED"
                );

                heartbeatFailure.cause = error;

                stopTimer();

                if (!abortController.signal.aborted) {
                    abortController.abort(heartbeatFailure);
                }

                console.error(
                    "Student document recovery lease renewal failed:",
                    error
                );
            } finally {
                heartbeatInProgress = false;
            }
        })();

        await heartbeatTask;
    };

    const heartbeatTimer = setInterval(() => {
        void renewRecoveryLease();
    }, recoveryHeartbeatIntervalMs);

    heartbeatTimer.unref?.();

    return {
        assertHealthy() {
            if (heartbeatFailure) {
                throw heartbeatFailure;
            }
        },

        async stop() {
            stopTimer();

            await heartbeatTask;
        },
    };
}

export async function uploadStudentDocumentOriginal({
    studentId,
    uploadedBy,
    file,
    originalFormat,
    verifiedMimeType,
    documentType,
    educationRecordId,
}) {
    if (
        !studentId ||
        !uploadedBy ||
        !file?.path ||
        !file?.originalname ||
        !Number.isSafeInteger(file.size) ||
        file.size < 1 ||
        !["pdf", "jpg", "jpeg", "png", "webp"].includes(originalFormat) ||
        verifiedMimeType !== allowedMimeTypes[originalFormat] ||
        typeof documentType !== "string" ||
        !documentType.trim() ||
        documentType.trim().length > 100
    ) {
        throw new Error("INVALID_STUDENT_DOCUMENT_UPLOAD_DETAILS");
    }

    if (educationRecordId !== undefined && educationRecordId !== null) {
        if (!mongoose.isObjectIdOrHexString(educationRecordId)) {
            throw new Error("INVALID_EDUCATION_RECORD_ID");
        }

        const educationRecordExists = await Student.exists({
            _id: studentId,
            "educationHistory._id": educationRecordId,
        });

        if (!educationRecordExists) {
            throw new Error("EDUCATION_RECORD_NOT_FOUND_FOR_STUDENT");
        }
    }

    const storageProvider =
        process.env.STUDENT_DOCUMENT_STORAGE_PROVIDER;

    if (storageProvider !== "aws") {
        throw new Error("STUDENT_DOCUMENT_STORAGE_PROVIDER_MUST_BE_AWS");
    }

    const uploadAttemptId = randomUUID();
    const uploadLeaseToken = randomUUID();

    const originalStorageKey =
        `originals/student-${studentId}-${uploadAttemptId}.${originalFormat}`;

    const recoveryLeaseUntil = new Date(
        Date.now() + recoveryGracePeriodMs
    );

    const originalFileName = getSafeFileName(file.originalname);

    // Save the attempt and its lease ownership before uploading.
    const uploadAttempt = await StudentDocumentUploadAttempt.create({
        student: studentId,
        uploadedBy,
        educationRecordId: educationRecordId || undefined,
        uploadAttemptId,
        storageProvider,
        originalStorageKey,
        documentType: documentType.trim(),
        originalFileName,
        originalFormat,
        originalMimeType: verifiedMimeType,
        originalBytes: file.size,
        status: "uploading",
        recoveryLeaseUntil,
        recoveryLeaseToken: uploadLeaseToken,
    });

    const abortController = new AbortController();

    const recoveryHeartbeat = startRecoveryLeaseHeartbeat(
        uploadAttempt._id,
        uploadLeaseToken,
        abortController
    );

    try {
        // Stage 1: Upload the exact original document to private S3.
        const originalAsset = await uploadOriginalDocument({
            filePath: file.path,
            originalStorageKey,
            originalFormat,
            signal: abortController.signal,
        });

        recoveryHeartbeat.assertHealthy();

        if (
            originalAsset?.storageKey !== originalStorageKey ||
            !Number.isSafeInteger(originalAsset?.bytes) ||
            originalAsset.bytes < 1 ||
            originalAsset.bytes !== file.size
        ) {
            throw new Error(
                "INVALID_STUDENT_DOCUMENT_STORAGE_RESULT"
            );
        }

        // Stage 2: Record that S3 upload succeeded.
        // The lease token proves this upload still owns the attempt.
        const updatedAttempt =
            await StudentDocumentUploadAttempt.findOneAndUpdate(
                {
                    _id: uploadAttempt._id,
                    status: "uploading",
                    recoveryLeaseToken: uploadLeaseToken,
                },
                {
                    $set: {
                        status: "originalUploaded",
                        recoveryLeaseUntil: new Date(
                            Date.now() + recoveryGracePeriodMs
                        ),
                        lastError: null,
                    },
                },
                {
                    returnDocument: "after",
                    runValidators: true,
                }
            );

        if (!updatedAttempt) {
            throw new Error(
                "STUDENT_DOCUMENT_RECOVERY_LEASE_LOST"
            );
        }

        recoveryHeartbeat.assertHealthy();

        // Stop the heartbeat before the transaction.
        await recoveryHeartbeat.stop();

        recoveryHeartbeat.assertHealthy();

        // Stage 3: Create the document and complete the attempt
        // together in one MongoDB transaction.
        const session = await mongoose.startSession();

        let createdStudentDocument;
        let completedAttempt;

        try {
            await session.withTransaction(async () => {
                const [studentDocument] =
                    await StudentDocument.create(
                        [
                            {
                                student: studentId,
                                uploadedBy,
                                uploadAttempt: uploadAttempt._id,
                                educationRecordId:
                                    educationRecordId || undefined,
                                documentType: documentType.trim(),
                                originalFileName,
                                originalFormat,
                                originalMimeType: verifiedMimeType,
                                originalStorageKey:
                                    originalAsset.storageKey,
                                originalBytes: originalAsset.bytes,
                                storageProvider,
                                status: "active",
                            },
                        ],
                        {
                            session,
                        }
                    );

                const updatedCompletedAttempt =
                    await StudentDocumentUploadAttempt.findOneAndUpdate(
                        {
                            _id: uploadAttempt._id,
                            status: "originalUploaded",
                            recoveryLeaseToken: uploadLeaseToken,
                        },
                        {
                            $set: {
                                status: "completed",
                                studentDocument: studentDocument._id,
                                recoveryLeaseUntil: null,
                                recoveryLeaseToken: null,
                                lastError: null,
                            },
                        },
                        {
                            returnDocument: "after",
                            runValidators: true,
                            session,
                        }
                    );

                if (!updatedCompletedAttempt) {
                    throw new Error(
                        "STUDENT_DOCUMENT_RECOVERY_LEASE_LOST"
                    );
                }

                createdStudentDocument = studentDocument;
                completedAttempt = updatedCompletedAttempt;
            });
        } finally {
            await session.endSession();
        }

        return {
            uploadAttempt: completedAttempt,
            studentDocument: createdStudentDocument,
            originalAsset,
        };
    } catch (error) {
        // Preserve the S3 object and attempt record.
        // Only the current lease owner may update this attempt.
        try {
            await StudentDocumentUploadAttempt.updateOne(
                {
                    _id: uploadAttempt._id,
                    status: {
                        $in: activeUploadStatuses,
                    },
                    recoveryLeaseToken: uploadLeaseToken,
                },
                {
                    $set: {
                        lastError: String(
                            error?.message ||
                            "STUDENT_DOCUMENT_UPLOAD_FAILED"
                        ).slice(0, 500),
                        recoveryLeaseUntil: new Date(
                            Date.now() + recoveryGracePeriodMs
                        ),
                    },
                }
            );
        } catch (databaseError) {
            console.error(
                "Failed to update student document upload attempt:",
                databaseError
            );
        }

        throw error;
    } finally {
        await recoveryHeartbeat.stop();
    }
}
