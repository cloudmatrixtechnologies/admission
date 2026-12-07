
import mongoose from "mongoose";

const studentDocumentSchema = new mongoose.Schema(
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
        uploadAttempt: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "StudentDocumentUploadAttempt",
            required: true,
            immutable: true,
        },
        educationRecordId: {
            type: mongoose.Schema.Types.ObjectId,
            default: undefined,
        },
        documentType: {
            type: String,
            required: true,
            trim: true,
            maxlength: 100,
        },
        originalFileName: {
            type: String,
            required: true,
            trim: true,
            maxlength: 255,
        },
        originalFormat: {
            type: String,
            required: true,
            enum: ["pdf", "jpg", "jpeg", "png", "webp"],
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
        },
        originalStorageKey: {
            type: String,
            required: true,
            trim: true,
            maxlength: 500,
        },
        originalBytes: {
            type: Number,
            required: true,
            min: 1,
        },
        storageProvider: {
            type: String,
            required: true,
            enum: ["aws"],
            default: "aws",
        },
        status: {
            type: String,
            enum: ["pending", "active", "failed"],
            default: "pending",
        },
    },
    {
        timestamps: true,
        strict: "throw",
    }
);

studentDocumentSchema.index({
    student: 1,
    createdAt: -1,
});

studentDocumentSchema.index({
    student: 1,
    educationRecordId: 1,
    createdAt: -1,
});

studentDocumentSchema.index({
    uploadedBy: 1,
    createdAt: -1,
});

// One upload attempt can create only one StudentDocument.
// The partial index also avoids conflicts with any older
// development records that do not have uploadAttempt yet.
studentDocumentSchema.index(
    {
        uploadAttempt: 1,
    },
    {
        unique: true,
        partialFilterExpression: {
            uploadAttempt: {
                $type: "objectId",
            },
        },
    }
);

const StudentDocument = mongoose.model(
    "StudentDocument",
    studentDocumentSchema
);

export default StudentDocument;
