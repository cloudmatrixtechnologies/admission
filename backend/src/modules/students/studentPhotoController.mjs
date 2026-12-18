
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
    let operationLease;
    let leaseHeartbeat;
    let session;

    try {
        const student = req.studentProfile;
        const studentId = student._id.toString();

        // Acquire deletion protection before starting the S3 upload.
        operationLease = await acquireStudentOperationLease({
            studentId,
            operationType: "photoUpload",
        });

        // Keep the lease active while the upload is running.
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
            }
        );

        // Never save photo metadata after losing deletion protection.
        leaseHeartbeat.throwIfLeaseLost();

        const oldStorageKey = student.photo?.storageKey;

        student.photo = {
            storageKey: uploadedPhoto.storageKey,
            format: uploadedPhoto.format,
        };

        // The guard write and Student metadata save must commit together.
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

        // Delete the old photo only after the new photo is committed.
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
        // Verify MongoDB before deleting a newly uploaded S3 object.
        if (uploadedPhoto?.storageKey) {
            let safeToDeleteUploadedPhoto = false;

            try {
                const currentStudent = await Student.findById(
                    req.studentProfile._id
                )
                    .select("photo.storageKey")
                    .read("primary")
                    .lean();

                // Delete only when the database confirms that this
                // Student no longer references the uploaded object.
                safeToDeleteUploadedPhoto =
                    currentStudent?.photo?.storageKey !==
                    uploadedPhoto.storageKey;
            } catch (verificationError) {
                // If verification fails, preserve the S3 object.
                console.error(
                    "Unable to verify uploaded student photo reference:",
                    verificationError
                );
            }

            if (safeToDeleteUploadedPhoto) {
                try {
                    await deleteStudentPhoto(uploadedPhoto.storageKey);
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
                new Error("Unable to upload student photo. Please try again."),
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
        // Stop heartbeat before releasing the lease.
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
