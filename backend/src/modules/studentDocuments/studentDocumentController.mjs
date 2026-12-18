
import mongoose from "mongoose";
import { unlink } from "node:fs/promises";

import StudentDocument from "./studentDocumentModel.mjs";

import {
    uploadStudentDocumentOriginal,
} from "./studentDocumentUploadService.mjs";

import {
    generateOriginalViewUrl,
    generateOriginalDownloadUrl,
    getOriginalDocumentStream,
    deleteDocumentAsset,
} from "../../services/storages/studentDocumentStorageService.mjs";

const signedUrlExpirationSeconds = 300;

async function deleteTemporaryFile(filePath) {
    if (!filePath) {
        return;
    }

    try {
        await unlink(filePath);
    } catch (error) {
        if (error.code !== "ENOENT") {
            console.error(
                "Unable to delete temporary student document:",
                error
            );
        }
    }
}

function isValidDocumentId(documentId) {
    return mongoose.isObjectIdOrHexString(documentId);
}

async function findActiveStudentDocument(
    studentProfile,
    documentId
) {
    if (!isValidDocumentId(documentId)) {
        return null;
    }

    return StudentDocument.findOne({
        _id: documentId,
        student: studentProfile._id,
        status: "active",
    });
}

function getSafeFileName(fileName) {
    return String(fileName || "student-document")
        .replace(/[\r\n"\\]/g, "_")
        .slice(0, 255);
}

export async function uploadStudentDocumentController(
    req,
    res,
    next
) {
    const temporaryFilePath = req.file?.path;

    let forwardedError;

    try {
        const studentProfile = req.studentProfile;
        const uploadedBy = req.user?.id;

        if (!studentProfile) {
            return res.status(404).json({
                success: false,
                message: "Student profile not found.",
            });
        }

        if (!uploadedBy) {
            return res.status(401).json({
                success: false,
                message: "Authentication required. Please log in.",
            });
        }

        if (!req.file || !req.studentDocumentFileType) {
            return res.status(400).json({
                success: false,
                message: "A valid student document is required.",
            });
        }

        const documentType = req.body?.documentType;

        const educationRecordId =
            typeof req.body?.educationRecordId === "string"
                ? req.body.educationRecordId.trim() || undefined
                : undefined;

        const uploadResult = await uploadStudentDocumentOriginal({
            studentId: studentProfile._id.toString(),
            uploadedBy,
            file: req.file,
            originalFormat: req.studentDocumentFileType.extension,
            verifiedMimeType: req.studentDocumentFileType.mimeType,
            documentType,
            educationRecordId,
        });

        const document = uploadResult.studentDocument;

        return res.status(201).json({
            success: true,
            message: "Student document uploaded successfully.",
            document: {
                id: document._id.toString(),
                studentId: studentProfile._id.toString(),
                documentType: document.documentType,
                originalFileName: document.originalFileName,
                originalFormat: document.originalFormat,
                originalMimeType: document.originalMimeType,
                originalBytes: document.originalBytes,
                educationRecordId:
                    document.educationRecordId?.toString() || null,
                status: document.status,
                createdAt: document.createdAt,
            },
        });
    } catch (error) {
        console.error(
            "Student document upload failed:",
            error
        );

        const badRequestErrors = [
            "INVALID_STUDENT_DOCUMENT_UPLOAD_DETAILS",
            "INVALID_EDUCATION_RECORD_ID",
        ];

        if (badRequestErrors.includes(error.message)) {
            return res.status(400).json({
                success: false,
                message: "Invalid student document details.",
            });
        }

        if (
            error.message ===
            "EDUCATION_RECORD_NOT_FOUND_FOR_STUDENT"
        ) {
            return res.status(404).json({
                success: false,
                message: "Education record not found for this student.",
            });
        }

        forwardedError = error;
    } finally {
        await deleteTemporaryFile(temporaryFilePath);
    }

    if (forwardedError) {
        return next(forwardedError);
    }
}

export async function getStudentDocumentsController(
    req,
    res,
    next
) {
    try {
        const studentProfile = req.studentProfile;

        if (!studentProfile) {
            return res.status(404).json({
                success: false,
                message: "Student profile not found.",
            });
        }

        const documents = await StudentDocument.find({
            student: studentProfile._id,
            status: "active",
        })
            .select(
                "_id documentType originalFileName originalFormat originalMimeType originalBytes educationRecordId status createdAt updatedAt"
            )
            .sort({ createdAt: -1 })
            .lean();

        return res.status(200).json({
            success: true,
            count: documents.length,
            documents: documents.map((document) => ({
                id: document._id.toString(),
                documentType: document.documentType,
                originalFileName: document.originalFileName,
                originalFormat: document.originalFormat,
                originalMimeType: document.originalMimeType,
                originalBytes: document.originalBytes,
                educationRecordId:
                    document.educationRecordId?.toString() || null,
                status: document.status,
                createdAt: document.createdAt,
                updatedAt: document.updatedAt,
            })),
        });
    } catch (error) {
        return next(error);
    }
}

export async function viewStudentDocumentController(
    req,
    res,
    next
) {
    let documentStream;

    try {
        const studentProfile = req.studentProfile;

        if (!studentProfile) {
            return res.status(404).json({
                success: false,
                message: "Student profile not found.",
            });
        }

        const document = await findActiveStudentDocument(
            studentProfile,
            req.params.documentId
        );

        if (!document) {
            return res.status(404).json({
                success: false,
                message: "Student document not found.",
            });
        }

        if (req.studentDocumentAccess === "owner") {
            const viewUrl = await generateOriginalViewUrl({
                storageKey: document.originalStorageKey,
                originalFormat: document.originalFormat,
            });

            return res.status(200).json({
                success: true,
                viewUrl,
                expiresIn: signedUrlExpirationSeconds,
            });
        }

        if (req.studentDocumentAccess !== "staff") {
            return res.status(403).json({
                success: false,
                message: "You are not authorized to view this document.",
            });
        }

        const streamResult = await getOriginalDocumentStream({
            storageKey: document.originalStorageKey,
            range: req.headers.range,
        });

        documentStream = streamResult.body;

        res.status(streamResult.statusCode);

        res.set({
            "Content-Type": document.originalMimeType,
            "Accept-Ranges": streamResult.acceptRanges,
            "Content-Disposition":
                `inline; filename="${getSafeFileName(document.originalFileName)}"`,
            "Cache-Control": "private, no-store",
            "X-Content-Type-Options": "nosniff",
        });

        if (streamResult.contentLength !== undefined) {
            res.set(
                "Content-Length",
                String(streamResult.contentLength)
            );
        }

        if (streamResult.contentRange) {
            res.set(
                "Content-Range",
                streamResult.contentRange
            );
        }

        documentStream.on("error", (error) => {
            console.error(
                "Student document streaming failed:",
                error
            );

            if (!res.headersSent) {
                next(error);
            } else {
                res.destroy(error);
            }
        });

        req.on("aborted", () => {
            if (documentStream && !documentStream.destroyed) {
                documentStream.destroy();
            }
        });

        res.on("close", () => {
            if (
                !res.writableEnded &&
                documentStream &&
                !documentStream.destroyed
            ) {
                documentStream.destroy();
            }
        });

        return documentStream.pipe(res);
    } catch (error) {
        if (documentStream && !documentStream.destroyed) {
            documentStream.destroy();
        }

        if (
            error.$metadata?.httpStatusCode === 416 ||
            error.name === "InvalidRange"
        ) {
            return res.status(416).json({
                success: false,
                message: "Requested document range is not valid.",
            });
        }

        return next(error);
    }
}

export async function downloadStudentDocumentController(
    req,
    res,
    next
) {
    try {
        if (req.studentDocumentAccess !== "owner") {
            return res.status(403).json({
                success: false,
                message: "Only the parent or student can download documents.",
            });
        }

        const studentProfile = req.studentProfile;

        if (!studentProfile) {
            return res.status(404).json({
                success: false,
                message: "Student profile not found.",
            });
        }

        const document = await findActiveStudentDocument(
            studentProfile,
            req.params.documentId
        );

        if (!document) {
            return res.status(404).json({
                success: false,
                message: "Student document not found.",
            });
        }

        const downloadUrl = await generateOriginalDownloadUrl({
            storageKey: document.originalStorageKey,
            fileName: document.originalFileName,
            originalFormat: document.originalFormat,
        });

        return res.status(200).json({
            success: true,
            downloadUrl,
            expiresIn: signedUrlExpirationSeconds,
        });
    } catch (error) {
        return next(error);
    }
}
export async function deleteStudentDocumentController(
    req,
    res,
    next
) {
    try {
        const studentProfile = req.studentProfile;

        if (!studentProfile) {
            return res.status(404).json({
                success: false,
                message: "Student profile not found.",
            });
        }

        // Find document belonging to this student
        const document = await findActiveStudentDocument(
            studentProfile,
            req.params.documentId
        );

        if (!document) {
            return res.status(404).json({
                success: false,
                message: "Student document not found.",
            });
        }

        // Delete original file from AWS S3
        await deleteDocumentAsset({
            storageKey: document.originalStorageKey,
        });

        // Delete document record from MongoDB
        const deleteResult = await StudentDocument.deleteOne({
            _id: document._id,
            student: studentProfile._id,
            status: "active",
        });

        if (deleteResult.deletedCount !== 1) {
            return res.status(409).json({
                success: false,
                message: "Document could not be deleted.",
            });
        }

        return res.status(200).json({
            success: true,
            message: "Student document deleted successfully.",
            documentId: document._id.toString(),
        });

    } catch (error) {
        console.error(
            "Student document deletion failed:",
            error
        );

        return next(error);
    }
}