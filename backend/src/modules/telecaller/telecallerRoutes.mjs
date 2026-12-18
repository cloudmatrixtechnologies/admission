
import express from "express";

import {
    getTelecallerDashboardController,
    getTelecallerAssignedLeadsController,
    getTelecallerFollowUpsController,
    getTelecallerCollegesController,
} from "./telecallerController.mjs";

import { requireAuth } from "../auth/authMiddleware.mjs";
import { allowRoles } from "../auth/roleMiddleware.mjs";
import { requirePasswordChanged } from "../auth/requirePasswordChanged.mjs";

const router = express.Router();

router.use(requireAuth);
router.use(requirePasswordChanged);
router.use(allowRoles("telecaller"));

// Telecaller dashboard.
router.get(
    "/dashboard",
    getTelecallerDashboardController
);

// Assigned leads.
router.get(
    "/assigned-leads",
    getTelecallerAssignedLeadsController
);

// Follow-ups.
router.get(
    "/follow-ups",
    getTelecallerFollowUpsController
);

// Colleges.
router.get(
    "/colleges",
    getTelecallerCollegesController
);

export default router;

