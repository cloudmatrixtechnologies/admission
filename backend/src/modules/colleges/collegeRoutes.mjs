
import express from "express";
import rateLimit from "express-rate-limit";

import {
    createCollegeController,
    getPublishedCollegesController,
    getCollegeByIdController,
    getMyCollegesController,
    updateCollegeController,
    getPendingCollegeRequestsController,
    approveCollegeController,
    rejectCollegeController,
} from "./collegeController.mjs";

import {
    getCollegeDashboardController,
} from "./collegeDashboardController.mjs";

import {
    createCollegeStaffController,
    getCollegeStaffController,
    updateCollegeStaffController,
    deleteCollegeStaffController,
    activateCollegeStaffController,
} from "./collegeStaffController.mjs";

import {
    uploadCollegeImagesController,
    removeCollegeGalleryImageController,
} from "./collegeImageController.mjs";

import {
    validateCollegeImages,
} from "./collegeImageValidation.mjs";

import { requireAuth } from "../auth/authMiddleware.mjs";
import { allowRoles } from "../auth/roleMiddleware.mjs";
import { requirePasswordChanged } from "../auth/requirePasswordChanged.mjs";

const router = express.Router();

// Limit staff activation attempts.
const staffActivationLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 5,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        success: false,
        message: "Too many activation attempts. Please try again later.",
    },
});

// College Admin dashboard.
router.get(
    "/dashboard",
    requireAuth,
    requirePasswordChanged,
    allowRoles("collegeAdmin"),
    getCollegeDashboardController
);

// Get all published colleges.
router.get(
    "/",
    getPublishedCollegesController
);

// Staff mobile OTP activation.
router.post(
    "/staff/activate",
    staffActivationLimiter,
    activateCollegeStaffController
);

// Get logged-in college admin colleges.
router.get(
    "/my-colleges",
    requireAuth,
    requirePasswordChanged,
    allowRoles("collegeAdmin"),
    getMyCollegesController
);

// Get pending college requests.
router.get(
    "/admin/requests",
    requireAuth,
    requirePasswordChanged,
    allowRoles("superAdmin"),
    getPendingCollegeRequestsController
);

// Upload college images.
router.post(
    "/:collegeId/images",
    requireAuth,
    requirePasswordChanged,
    allowRoles("collegeAdmin"),
    validateCollegeImages,
    uploadCollegeImagesController
);

// Remove a college gallery image.
router.delete(
    "/:collegeId/images/gallery",
    requireAuth,
    requirePasswordChanged,
    allowRoles("collegeAdmin"),
    removeCollegeGalleryImageController
);

// Approve college.
router.patch(
    "/:collegeId/approve",
    requireAuth,
    requirePasswordChanged,
    allowRoles("superAdmin"),
    approveCollegeController
);

// Reject college.
router.patch(
    "/:collegeId/reject",
    requireAuth,
    requirePasswordChanged,
    allowRoles("superAdmin"),
    rejectCollegeController
);

// Update college.
router.patch(
    "/:collegeId",
    requireAuth,
    requirePasswordChanged,
    allowRoles("collegeAdmin"),
    updateCollegeController
);

// Create college staff.
router.post(
    "/:collegeId/staff",
    requireAuth,
    requirePasswordChanged,
    allowRoles("collegeAdmin"),
    createCollegeStaffController
);

// Get college staff list.
router.get(
    "/:collegeId/staff",
    requireAuth,
    requirePasswordChanged,
    allowRoles("collegeAdmin"),
    getCollegeStaffController
);

// Update college staff.
router.patch(
    "/:collegeId/staff/:staffId",
    requireAuth,
    requirePasswordChanged,
    allowRoles("collegeAdmin"),
    updateCollegeStaffController
);

// Delete college staff.
router.delete(
    "/:collegeId/staff/:staffId",
    requireAuth,
    requirePasswordChanged,
    allowRoles("collegeAdmin"),
    deleteCollegeStaffController
);

// Get college by ID.
router.get(
    "/:collegeId",
    getCollegeByIdController
);

// Create college.
router.post(
    "/",
    requireAuth,
    requirePasswordChanged,
    allowRoles("collegeAdmin"),
    createCollegeController
);

export default router;
