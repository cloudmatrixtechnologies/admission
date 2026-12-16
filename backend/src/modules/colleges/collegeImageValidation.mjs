
import { fileTypeFromBuffer } from "file-type";

import {
    receiveCollegeImages,
} from "./collegeImageUpload.mjs";

const allowedImageTypes = new Set([
    "image/jpeg",
    "image/png",
    "image/webp",
]);

function createUploadError(message, statusCode) {
    const error = new Error(message);
    error.statusCode = statusCode;
    return error;
}

export function validateCollegeImages(req, res, next) {
    receiveCollegeImages(req, res, async (error) => {
        if (error) {
            if (error.code === "LIMIT_FILE_SIZE") {
                return next(
                    createUploadError(
                        "Each college image must not exceed 5 MB.",
                        413
                    )
                );
            }

            if (
                error.code === "LIMIT_UNEXPECTED_FILE" ||
                error.code === "LIMIT_FILE_COUNT"
            ) {
                return next(
                    createUploadError(
                        "Invalid college image field or image count.",
                        400
                    )
                );
            }

            if (error.message === "INVALID_COLLEGE_IMAGE_TYPE") {
                return next(
                    createUploadError(
                        "Only JPEG, PNG, and WebP images are allowed.",
                        400
                    )
                );
            }

            return next(
                createUploadError(
                    "Unable to process college images.",
                    400
                )
            );
        }

        try {
            const imageGroups = [
                req.files?.thumbnailImage || [],
                req.files?.coverImage || [],
                req.files?.galleryImages || [],
            ];

            for (const imageGroup of imageGroups) {
                for (const file of imageGroup) {
                    const detectedType = await fileTypeFromBuffer(
                        file.buffer
                    );

                    if (
                        !detectedType ||
                        !allowedImageTypes.has(detectedType.mime) ||
                        detectedType.mime !== file.mimetype
                    ) {
                        return next(
                            createUploadError(
                                "Invalid image content. Upload genuine JPEG, PNG, or WebP images.",
                                400
                            )
                        );
                    }

                    file.detectedImageType = detectedType;
                }
            }

            return next();
        } catch (validationError) {
            return next(validationError);
        }
    });
}
