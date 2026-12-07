
import multer from "multer";
import path from "node:path";
import { randomUUID } from "node:crypto";
import fs from "node:fs";

const uploadDirectory = path.resolve(
    process.cwd(),
    "uploads",
    "studentDocuments"
);

fs.mkdirSync(uploadDirectory, { recursive: true });

const allowedExtensions = new Set([
    ".pdf",
    ".jpg",
    ".jpeg",
    ".png",
    ".webp",
]);

const storage = multer.diskStorage({
    destination(req, file, callback) {
        callback(null, uploadDirectory);
    },

    filename(req, file, callback) {
        const temporaryFileName = `${randomUUID()}${path.extname(
            file.originalname
        ).toLowerCase()}`;

        callback(null, temporaryFileName);
    },
});

let uploadMiddleware;

function getUploadMiddleware() {
    if (uploadMiddleware) {
        return uploadMiddleware;
    }

    const maxFileSizeMb = Number(
        process.env.STUDENT_DOCUMENT_MAX_SIZE_MB || 25
    );

    if (
        !Number.isSafeInteger(maxFileSizeMb) ||
        maxFileSizeMb < 1 ||
        maxFileSizeMb > 25
    ) {
        throw new Error(
            "STUDENT_DOCUMENT_MAX_SIZE_MB must be a whole number between 1 and 25."
        );
    }

    const maxFileSizeBytes = maxFileSizeMb * 1024 * 1024;

    uploadMiddleware = multer({
        storage,

        limits: {
            fileSize: maxFileSizeBytes,
            files: 1,
            fields: 2,
            parts: 3,
        },

        fileFilter(req, file, callback) {
            const extension = path.extname(
                file.originalname
            ).toLowerCase();

            if (!allowedExtensions.has(extension)) {
                return callback(
                    new Error(
                        "Only PDF, JPG, JPEG, PNG, and WebP files are allowed."
                    )
                );
            }

            callback(null, true);
        },
    }).single("document");

    return uploadMiddleware;
}

export function receiveStudentDocument(req, res, next) {
    getUploadMiddleware()(req, res, next);
}
