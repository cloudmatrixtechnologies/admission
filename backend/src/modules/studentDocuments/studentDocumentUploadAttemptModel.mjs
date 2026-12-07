
import mongoose from "mongoose";

const studentDocumentUploadAttemptSchema = new mongoose.Schema(
    {
        student: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Student",
            required: true,
            immutable: true,
        },
        uploadedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            immutable: true,
        },
        educationRecordId: {
            type: mongoose.Schema.Types.ObjectId,
            default: undefined,
            immutable: true,
        },
        uploadAttemptId: {
            type: String,
            required: true,
            unique: true,
            immutable: true,
            trim: true,
            maxlength: 100,
        },
        storageProvider: {
            type: String,
            required: true,
            enum: ["aws"],
            default: "aws",
        },
        originalStorageKey: {
            type: String,
            required: true,
            unique: true,
            immutable: true,
            trim: true,
            maxlength: 500,
        },
        documentType: {
            type: String,
            required: true,
            trim: true,
            maxlength: 100,
            immutable: true,
        },
        originalFileName: {
            type: String,
            required: true,
            trim: true,
            maxlength: 255,
            immutable: true,
        },
        originalFormat: {
            type: String,
            required: true,
            enum: ["pdf", "jpg", "jpeg", "png", "webp"],
            immutable: true,
        },
        originalMimeType: {
            type: String,
            required: true,
            enum: [
                "application/pdf",
                "image/jpeg",
                "image/png",
                "image/webp",
            ],
            immutable: true,
        },
        originalBytes: {
            type: Number,
            required: true,
            min: 1,
            immutable: true,
        },
        status: {
            type: String,
            required: true,
            enum: [
                "uploading",
                "originalUploaded",
                "recovering",
                "completed",
                "failed",
                "cleanupPending",
                "cleaned",
            ],
            default: "uploading",
        },
        studentDocument: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "StudentDocument",
            default: null,
        },
        lastError: {
            type: String,
            maxlength: 500,
            default: null,
        },
        cleanupAttempts: {
            type: Number,
            default: 0,
            min: 0,
        },
        lastCleanupAttemptAt: {
            type: Date,
            default: null,
        },
        recoveryLeaseUntil: {
            type: Date,
            default: null,
        },
        recoveryLeaseToken: {
            type: String,
            default: null,
            maxlength: 100,
        },
        recoveryAttempts: {
            type: Number,
            default: 0,
            min: 0,
        },
        lastRecoveryAttemptAt: {
            type: Date,
            default: null,
        },
    },
    {
        timestamps: true,
        strict: "throw",
    }
);

studentDocumentUploadAttemptSchema.index({
    status: 1,
    recoveryLeaseUntil: 1,
});

studentDocumentUploadAttemptSchema.index({
    status: 1,
    updatedAt: 1,
});

const StudentDocumentUploadAttempt = mongoose.model(
    "StudentDocumentUploadAttempt",
    studentDocumentUploadAttemptSchema
);

export default StudentDocumentUploadAttempt;
