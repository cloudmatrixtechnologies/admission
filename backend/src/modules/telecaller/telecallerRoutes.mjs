
import express from "express";

import {
  getTelecallerDashboardController,
  getTelecallerAssignedLeadsController,
  getTelecallerFollowUpsController,
  getTelecallerCollegesController,
  getTelecallerLeadDetailsController,
  updateTelecallerCallStatusController,
  createTelecallerFollowUpController,
  updateTelecallerFollowUpController,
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

// Update lead call status.
router.patch(
  "/assigned-leads/:leadId/call-status",
  updateTelecallerCallStatusController
);

// Create lead follow-up.
router.post(
  "/assigned-leads/:leadId/follow-ups",
  createTelecallerFollowUpController
);

// Single assigned lead details.
router.get(
  "/assigned-leads/:leadId",
  getTelecallerLeadDetailsController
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

// Update lead follow-up.
router.patch(
  "/assigned-leads/:leadId/follow-ups/:followUpId",
  updateTelecallerFollowUpController
);

export default router;

