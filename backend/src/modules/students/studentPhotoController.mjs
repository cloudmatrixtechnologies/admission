
import mongoose from "mongoose";

import Student from "./studentModel.mjs";

import {
    uploadStudentPhoto,
    deleteStudentPhoto,
} from "../../services/storages/studentPhotoStorageService.mjs";

import {
    acquireStudentOperationLease,
    commitStudentOperation,
    startStudentOperationLeaseHeartbeat,
    releaseStudentOperationLease,
} from "../accountDeletion/studentDeletionGuardService.mjs";

export async function uploadStudentPhotoController(req, res, next) {
    let uploadedPhoto;
    let uploadedPhotoStorageKey;
    let operationLease;
    let leaseHeartbeat;
    let session;

    try {
        const student = req.studentProfile;
        const studentId = student._id.toString();

        operationLease = await acquireStudentOperationLease({
            studentId,
            operationType: "photoUpload",
        });

        leaseHeartbeat = startStudentOperationLeaseHeartbeat({
            studentId,
            operationId: operationLease.operationId,
            leaseDurationMs: operationLease.leaseDurationMs,
        });

        uploadedPhoto = await uploadStudentPhoto(
            req.file.buffer,
            studentId,
            req.studentPhotoFileType,
            {
                signal: leaseHeartbeat.signal,
                onStorageKey: (storageKey) => {
                    uploadedPhotoStorageKey = storageKey;
                },
            }
        );

        leaseHeartbeat.throwIfLeaseLost();

        const oldStorageKey = student.photo?.storageKey;

        student.photo = {
            storageKey: uploadedPhoto.storageKey,
            format: uploadedPhoto.format,
        };

        session = await mongoose.startSession();

        await session.withTransaction(async () => {
            leaseHeartbeat.throwIfLeaseLost();

            await commitStudentOperation({
                studentId,
                operationId: operationLease.operationId,
                session,
            });

            await student.save({ session });
        });

        if (
            oldStorageKey &&
            oldStorageKey !== uploadedPhoto.storageKey
        ) {
            try {
                await deleteStudentPhoto(oldStorageKey);
            } catch (deleteError) {
                console.error(
                    "Old student photo cleanup failed:",
                    deleteError
                );
            }
        }

        return res.status(200).json({
            success: true,
            message: "Student photo uploaded successfully.",
            student: {
                id: student._id,
                photo: {
                    available: true,
                    url: `/api/students/${student._id}/photo`,
                },
            },
        });
    } catch (error) {
        const newStorageKey =
            uploadedPhoto?.storageKey || uploadedPhotoStorageKey;

        if (newStorageKey) {
            let safeToDeleteUploadedPhoto = false;

            try {
                const currentStudent = await Student.findById(
                    req.studentProfile._id
                )
                    .select("photo.storageKey")
                    .read("primary")
                    .lean();

                safeToDeleteUploadedPhoto =
                    currentStudent?.photo?.storageKey !== newStorageKey;
            } catch (verificationError) {
                console.error(
                    "Unable to verify uploaded student photo reference:",
                    verificationError
                );
            }

            if (safeToDeleteUploadedPhoto) {
                try {
                    await deleteStudentPhoto(newStorageKey);
                } catch (deleteError) {
                    console.error(
                        "New student photo cleanup failed:",
                        deleteError
                    );
                }
            }
        }

        console.error("Student photo upload failed:", error);

        return next(
            Object.assign(
                new Error(
                    "Unable to upload student photo. Please try again."
                ),
                {
                    statusCode: [
                        "STUDENT_DELETION_IN_PROGRESS",
                        "OPERATION_COMMIT_REJECTED",
                        "OPERATION_LEASE_LOST",
                    ].includes(error.code)
                        ? 409
                        : 502,
                }
            )
        );
    } finally {
        if (leaseHeartbeat) {
            await leaseHeartbeat.stop().catch((heartbeatError) => {
                console.error(
                    "Student photo lease heartbeat shutdown failed:",
                    heartbeatError
                );
            });
        }

        if (operationLease) {
            await releaseStudentOperationLease({
                studentId: operationLease.studentId,
                operationId: operationLease.operationId,
            }).catch((releaseError) => {
                console.error(
                    "Student photo operation lease release failed:",
                    releaseError
                );
            });
        }

        if (session) {
            await session.endSession().catch((sessionError) => {
                console.error(
                    "Student photo MongoDB session cleanup failed:",
                    sessionError
                );
            });
        }
    }
}
