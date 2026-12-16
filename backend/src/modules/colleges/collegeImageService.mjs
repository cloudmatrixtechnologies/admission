
import mongoose from "mongoose";

import College from "./collegeModel.mjs";

import {
    uploadCollegeImage,
    deleteCollegeImage,
} from "./collegeImageStorage.mjs";

const allowedImageTypes = [
    "thumbnailImage",
    "coverImage",
    "galleryImages",
];

const maxGalleryImages = 8;

function createServiceError(message, statusCode) {
    const error = new Error(message);
    error.statusCode = statusCode;
    return error;
}

function validateCollegeId(collegeId) {
    if (!mongoose.isValidObjectId(collegeId)) {
        throw createServiceError("Invalid college ID.", 400);
    }
}

function getImageType(fieldName) {
    if (fieldName === "thumbnailImage") return "thumbnail";
    if (fieldName === "coverImage") return "cover";
    return "gallery";
}

export async function uploadCollegeImages(
    collegeId,
    collegeAdminId,
    files
) {
    validateCollegeId(collegeId);

    const college = await College.findOne({
        _id: collegeId,
        collegeAdmin: collegeAdminId,
    });

    if (!college) {
        throw createServiceError(
            "College not found or access denied.",
            404
        );
    }

    if (
        college.approvalStatus === "approved" &&
        college.status === "active"
    ) {
        throw createServiceError(
            "Approved college images cannot be changed through this upload workflow.",
            403
        );
    }

    const imageFiles = files || {};

    const galleryFiles = imageFiles.galleryImages || [];

    if (
        college.galleryImages.length + galleryFiles.length >
        maxGalleryImages
    ) {
        throw createServiceError(
            `A maximum of ${maxGalleryImages} gallery images are allowed.`,
            400
        );
    }

    const hasImages = allowedImageTypes.some(
        (fieldName) => (imageFiles[fieldName] || []).length > 0
    );

    if (!hasImages) {
        throw createServiceError(
            "Please select at least one college image.",
            400
        );
    }

    const uploadedAssets = [];
    const oldStorageKeys = [];

    try {
        for (const fieldName of allowedImageTypes) {
            const currentFiles = imageFiles[fieldName] || [];

            for (const file of currentFiles) {
                const uploadedAsset = await uploadCollegeImage(
                    file.buffer,
                    college._id.toString(),
                    getImageType(fieldName)
                );

                uploadedAssets.push({
                    fieldName,
                    storageKey: uploadedAsset.storageKey,
                });
            }
        }

        for (const asset of uploadedAssets) {
            if (asset.fieldName === "thumbnailImage") {
                if (college.thumbnailImage) {
                    oldStorageKeys.push(college.thumbnailImage);
                }

                college.thumbnailImage = asset.storageKey;
            }

            if (asset.fieldName === "coverImage") {
                if (college.coverImage) {
                    oldStorageKeys.push(college.coverImage);
                }

                college.coverImage = asset.storageKey;
            }

            if (asset.fieldName === "galleryImages") {
                college.galleryImages.push(asset.storageKey);
            }
        }

        await college.save();

        for (const storageKey of oldStorageKeys) {
            try {
                await deleteCollegeImage(storageKey);
            } catch (deleteError) {
                console.error(
                    "Old college image cleanup failed:",
                    deleteError
                );
            }
        }

        return college;
    } catch (error) {
        for (const asset of uploadedAssets) {
            try {
                await deleteCollegeImage(asset.storageKey);
            } catch (deleteError) {
                console.error(
                    "College image rollback failed:",
                    deleteError
                );
            }
        }

        throw error;
    }
}

export async function removeCollegeGalleryImage(
    collegeId,
    collegeAdminId,
    imageStorageKey
) {
    validateCollegeId(collegeId);

    if (
        typeof imageStorageKey !== "string" ||
        !imageStorageKey.trim()
    ) {
        throw createServiceError(
            "A valid gallery image key is required.",
            400
        );
    }

    const college = await College.findOne({
        _id: collegeId,
        collegeAdmin: collegeAdminId,
    });

    if (!college) {
        throw createServiceError(
            "College not found or access denied.",
            404
        );
    }

    if (college.approvalStatus === "approved") {
        throw createServiceError(
            "Approved college gallery images cannot be changed.",
            403
        );
    }

    const imageIndex = college.galleryImages.indexOf(imageStorageKey);

    if (imageIndex === -1) {
        throw createServiceError(
            "College gallery image not found.",
            404
        );
    }

    college.galleryImages.splice(imageIndex, 1);

    await college.save();

    try {
        await deleteCollegeImage(imageStorageKey);
    } catch (deleteError) {
        console.error(
            "College gallery image cleanup failed:",
            deleteError
        );
    }

    return college;
}
