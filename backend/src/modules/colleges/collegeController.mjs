
import {
    createCollege,
    getPublishedColleges,
    getCollegeById,
    getMyColleges,
    updateCollege,
    getPendingCollegeRequests,
    approveCollege,
    rejectCollege,
} from "./collegeService.mjs";

import {
    generateCollegeImageUrl,
} from "./collegeImageStorage.mjs";

async function addCollegeImageUrls(college) {
    if (!college) {
        return college;
    }

    const collegeData = {
        ...college,
    };

    collegeData.thumbnailImageUrl = college.thumbnailImage
        ? generateCollegeImageUrl(college.thumbnailImage, "webp")
        : null;

    collegeData.coverImageUrl = college.coverImage
        ? generateCollegeImageUrl(college.coverImage, "webp")
        : null;

    collegeData.galleryImageUrls = (college.galleryImages || []).map(
        (storageKey) => ({
            storageKey,
            url: generateCollegeImageUrl(storageKey, "webp"),
        })
    );

    return collegeData;
}

async function addCollegeImageUrlsToList(colleges) {
    return Promise.all(
        colleges.map((college) => addCollegeImageUrls(college))
    );
}

export const createCollegeController = async (req, res, next) => {
    try {
        const college = await createCollege(req.body, req.user.id);
        const responseData = await addCollegeImageUrls(college.toObject());

        return res.status(201).json({
            success: true,
            message: "College submitted successfully. Waiting for approval.",
            data: responseData,
        });
    } catch (error) {
        return next(error);
    }
};

export const getPublishedCollegesController = async (req, res, next) => {
    try {
        const colleges = await getPublishedColleges(req.query);
        const responseData = await addCollegeImageUrlsToList(colleges);

        return res.status(200).json({
            success: true,
            count: responseData.length,
            data: responseData,
        });
    } catch (error) {
        return next(error);
    }
};

export const getCollegeByIdController = async (req, res, next) => {
    try {
        const college = await getCollegeById(req.params.collegeId);
        const responseData = await addCollegeImageUrls(college);

        return res.status(200).json({
            success: true,
            data: responseData,
        });
    } catch (error) {
        return next(error);
    }
};

export const getMyCollegesController = async (req, res, next) => {
    try {
        const colleges = await getMyColleges(req.user.id);
        const responseData = await addCollegeImageUrlsToList(colleges);

        return res.status(200).json({
            success: true,
            count: responseData.length,
            data: responseData,
        });
    } catch (error) {
        return next(error);
    }
};

export const updateCollegeController = async (req, res, next) => {
    try {
        const college = await updateCollege(
            req.params.collegeId,
            req.user.id,
            req.body
        );

        const responseData = await addCollegeImageUrls(college.toObject());

        return res.status(200).json({
            success: true,
            message: "College updated successfully.",
            data: responseData,
        });
    } catch (error) {
        return next(error);
    }
};

export const getPendingCollegeRequestsController = async (
    req,
    res,
    next
) => {
    try {
        const colleges = await getPendingCollegeRequests();
        const responseData = await addCollegeImageUrlsToList(colleges);

        return res.status(200).json({
            success: true,
            count: responseData.length,
            data: responseData,
        });
    } catch (error) {
        return next(error);
    }
};

export const approveCollegeController = async (req, res, next) => {
    try {
        const college = await approveCollege(
            req.params.collegeId,
            req.user.id
        );

        const responseData = await addCollegeImageUrls(college.toObject());

        return res.status(200).json({
            success: true,
            message: "College approved successfully.",
            data: responseData,
        });
    } catch (error) {
        return next(error);
    }
};

export const rejectCollegeController = async (req, res, next) => {
    try {
        const college = await rejectCollege(
            req.params.collegeId,
            req.user.id,
            req.body.rejectionReason
        );

        const responseData = await addCollegeImageUrls(college.toObject());

        return res.status(200).json({
            success: true,
            message: "College rejected successfully.",
            data: responseData,
        });
    } catch (error) {
        return next(error);
    }
};
