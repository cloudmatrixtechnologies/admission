
import { fileTypeFromFile } from "file-type";
import path from "node:path";
import { unlink } from "node:fs/promises";

const allowedFileTypes = {
    ".pdf": "application/pdf",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".png": "image/png",
    ".webp": "image/webp",
};

function createUploadError(message, statusCode) {
    const error = new Error(message);
    error.statusCode = statusCode;
    return error;
}

async function deleteTemporaryFile(filePath) {
    if (!filePath) {
        return;
    }

    try {
        await unlink(filePath);
    } catch (error) {
        if (error.code !== "ENOENT") {
            console.error(
                "Unable to delete temporary document:",
                error
            );
        }
    }
}

export async function validateStudentDocument(req, res, next) {
    if (!req.file) {
        return next(
            createUploadError("Student document is required.", 400)
        );
    }

    const temporaryFilePath = req.file.path;

    try {
        const detectedType = await fileTypeFromFile(
            temporaryFilePath
        );

        const extension = path.extname(
            req.file.originalname
        ).toLowerCase();

        const expectedMimeType = allowedFileTypes[extension];

        if (
            !detectedType ||
            !expectedMimeType ||
            detectedType.mime !== expectedMimeType 
        ) {
            await deleteTemporaryFile(temporaryFilePath);

            return next(
                createUploadError(
                    "Invalid document. Upload a genuine PDF, JPG, JPEG, PNG, or WebP file.",
                    400
                )
            );
        }

        req.studentDocumentFileType = {
            extension: extension.slice(1),
            mimeType: detectedType.mime,
        };

        return next();
    } catch (error) {
        await deleteTemporaryFile(temporaryFilePath);

        console.error(
            "Student document verification failed:",
            error
        );

        return next(
            createUploadError(
                "Unable to verify the uploaded document.",
                500
            )
        );
    }
}

export async function handleStudentDocumentUploadError(
    error,
    req,
    res,
    next
) {
    if (req.file?.path) {
        await deleteTemporaryFile(req.file.path);
    }

    if (error.code === "LIMIT_FILE_SIZE") {
        return next(
            createUploadError(
                "Document exceeds the configured upload size limit.",
                413
            )
        );
    }

    if (
    error.code === "LIMIT_UNEXPECTED_FILE" ||
    error.code === "LIMIT_FILE_COUNT" ||
    error.code === "LIMIT_FIELD_COUNT" ||
    error.code === "LIMIT_PART_COUNT" ||
    error.code === "LIMIT_FIELD_VALUE" ||
    error.code === "LIMIT_FIELD_KEY"
) {
    return next(
        createUploadError(
            "Invalid upload. Provide exactly one document and only the allowed document details.",
            400
        )
    );
}
    if (
        error.message?.startsWith(
            "Only PDF, JPG, JPEG, PNG, and WebP"
        )
    ) {
        return next(
            createUploadError(error.message, 400)
        );
    }

    return next(error);
}
