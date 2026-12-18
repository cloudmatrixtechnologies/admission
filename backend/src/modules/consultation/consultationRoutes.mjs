
import express from "express";
import rateLimit from "express-rate-limit";

import {
    getConsultationDashboardController,
} from "./consultationDashboardController.mjs";

import {
    createConsultationStaffController,
    getConsultationStaffController,
    updateConsultationStaffController,
    deleteConsultationStaffController,
    activateConsultationStaffController,
} from "./consultationStaffController.mjs";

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

// Consultation Admin dashboard.
router.get(
    "/dashboard",
    requireAuth,
    requirePasswordChanged,
    allowRoles("consultationAdmin"),
    getConsultationDashboardController
);

// Consultation Staff mobile OTP activation.
router.post(
    "/staff/activate",
    staffActivationLimiter,
    activateConsultationStaffController
);

// Create Consultation Staff.
router.post(
    "/staff",
    requireAuth,
    requirePasswordChanged,
    allowRoles("consultationAdmin"),
    createConsultationStaffController
);

// Get Consultation Staff list.
router.get(
    "/staff",
    requireAuth,
    requirePasswordChanged,
    allowRoles("consultationAdmin"),
    getConsultationStaffController
);

// Update Consultation Staff.
router.patch(
    "/staff/:staffId",
    requireAuth,
    requirePasswordChanged,
    allowRoles("consultationAdmin"),
    updateConsultationStaffController
);

// Delete Consultation Staff.
router.delete(
    "/staff/:staffId",
    requireAuth,
    requirePasswordChanged,
    allowRoles("consultationAdmin"),
    deleteConsultationStaffController
);

export default router;
