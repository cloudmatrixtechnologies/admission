
import {
    uploadCollegeImages,
    removeCollegeGalleryImage,
} from "./collegeImageService.mjs";

export async function uploadCollegeImagesController(req, res, next) {
    try {
        const college = await uploadCollegeImages(
            req.params.collegeId,
            req.user.id,
            req.files
        );

        return res.status(200).json({
            success: true,
            message: "College images uploaded successfully.",
            data: {
                collegeId: college._id,
                thumbnailImage: college.thumbnailImage,
                coverImage: college.coverImage,
                galleryImages: college.galleryImages,
            },
        });
    } catch (error) {
        return next(error);
    }
}

export async function removeCollegeGalleryImageController(req, res, next) {
    try {
        const college = await removeCollegeGalleryImage(
            req.params.collegeId,
            req.user.id,
            req.body.imageStorageKey
        );

        return res.status(200).json({
            success: true,
            message: "College gallery image removed successfully.",
            data: {
                collegeId: college._id,
                galleryImages: college.galleryImages,
            },
        });
    } catch (error) {
        return next(error);
    }
}
