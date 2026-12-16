
import cloudinary from "../../config/cloudinary.mjs";

const collegeImageFolder = "admission-panel/colleges";

const allowedFormats = ["jpg", "jpeg", "png", "webp"];

export async function uploadCollegeImage(fileBuffer, collegeId, imageType) {
    if (
        !Buffer.isBuffer(fileBuffer) ||
        fileBuffer.length === 0 ||
        typeof collegeId !== "string" ||
        !collegeId ||
        !["thumbnail", "cover", "gallery"].includes(imageType)
    ) {
        throw new Error("INVALID_COLLEGE_IMAGE_DETAILS");
    }

    return new Promise((resolve, reject) => {
        const uploadStream = cloudinary.uploader.upload_stream(
            {
                folder: `${collegeImageFolder}/${collegeId}`,
                public_id: `${imageType}-${Date.now()}`,
                resource_type: "image",
                type: "authenticated",
                allowed_formats: allowedFormats,
                overwrite: false,
                unique_filename: false,
                transformation: [
                    {
                        width: imageType === "thumbnail" ? 600 : 1600,
                        height: imageType === "thumbnail" ? 600 : 1000,
                        crop: "limit",
                        quality: "auto",
                        fetch_format: "auto",
                    },
                ],
            },
            (error, result) => {
                if (error) {
                    return reject(error);
                }

                if (
                    !result?.public_id ||
                    !result?.format ||
                    !result?.bytes
                ) {
                    return reject(
                        new Error("COLLEGE_IMAGE_UPLOAD_FAILED")
                    );
                }

                resolve({
                    storageKey: result.public_id,
                    format: result.format,
                    bytes: result.bytes,
                    imageType,
                });
            }
        );

        uploadStream.end(fileBuffer);
    });
}

export async function deleteCollegeImage(storageKey) {
    if (
        typeof storageKey !== "string" ||
        !storageKey.startsWith(`${collegeImageFolder}/`)
    ) {
        throw new Error("INVALID_COLLEGE_IMAGE_STORAGE_KEY");
    }

    const result = await cloudinary.uploader.destroy(storageKey, {
        resource_type: "image",
        type: "authenticated",
        invalidate: true,
    });

    if (
        result.result !== "ok" &&
        result.result !== "not found"
    ) {
        throw new Error("COLLEGE_IMAGE_DELETE_FAILED");
    }

    return {
        deleted: true,
        storageKey,
    };
}

export function generateCollegeImageUrl(storageKey, format) {
    if (
        typeof storageKey !== "string" ||
        !storageKey.startsWith(`${collegeImageFolder}/`) ||
        !allowedFormats.includes(format)
    ) {
        throw new Error("INVALID_COLLEGE_IMAGE_DETAILS");
    }

    const expiresAt = Math.floor(Date.now() / 1000) + 300;

    return cloudinary.utils.private_download_url(
        storageKey,
        format,
        {
            resource_type: "image",
            type: "authenticated",
            expires_at: expiresAt,
            attachment: false,
        }
    );
}
