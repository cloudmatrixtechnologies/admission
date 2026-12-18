
import express from "express";

import { requireAuth } from "../auth/authMiddleware.mjs";
import { allowRoles } from "../auth/roleMiddleware.mjs";
import { requirePasswordChanged } from "../auth/requirePasswordChanged.mjs";

import { createTelecallerController } from "./createTelecallerController.mjs";
import { getTelecallersController } from "./getTelecallersController.mjs";
import { getManagerDashboardController } from "./getManagerDashboardController.mjs";
import { getUnassignedLeadsController } from "./getUnassignedLeadsController.mjs";
import { getAssignedLeadsController } from "./getAssignedLeadsController.mjs";
import { getCallActivityController } from "./getCallActivityController.mjs";
import { getFollowUpActivityController } from "./getFollowUpActivityController.mjs";
import { updateFollowUpActivityController } from "./updateFollowUpActivityController.mjs";
import { bulkAssignLeadsController } from "./bulkAssignLeadsController.mjs";

const router = express.Router();

// Protect all Manager Admin routes.
router.use(requireAuth);
router.use(requirePasswordChanged);

// Telecaller management.
router.post(
    "/telecallers",
    allowRoles("managerAdmin"),
    createTelecallerController
);

router.get(
    "/telecallers",
    allowRoles("managerAdmin"),
    getTelecallersController
);

// Manager dashboard.
router.get(
    "/dashboard",
    allowRoles("managerAdmin"),
    getManagerDashboardController
);

// Lead management.
router.get(
    "/unassigned-leads",
    allowRoles("managerAdmin"),
    getUnassignedLeadsController
);

router.get(
    "/assigned-leads",
    allowRoles("managerAdmin"),
    getAssignedLeadsController
);

// Bulk assign leads to a telecaller.
router.patch(
    "/assign-leads",
    allowRoles("managerAdmin"),
    bulkAssignLeadsController
);

// Call activity.
router.get(
    "/call-activity",
    allowRoles("managerAdmin"),
    getCallActivityController
);

// Follow-up activity.
router.get(
    "/follow-ups",
    allowRoles("managerAdmin"),
    getFollowUpActivityController
);

router.patch(
    "/leads/:leadId/follow-ups/:followUpId",
    allowRoles("managerAdmin"),
    updateFollowUpActivityController
);

export default router;
