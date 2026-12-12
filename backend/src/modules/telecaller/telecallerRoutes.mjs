
import { Router } from "express";

import { requireAuth } from "../auth/authMiddleware.mjs";
import { allowRoles } from "../auth/roleMiddleware.mjs";

import {
  getTelecallerDashboardController,
  getTelecallerAssignedLeadsController,
  getTelecallerFollowUpsController,
  getTelecallerCollegesController,
} from "./telecallerController.mjs";

const router = Router();

// Get telecaller dashboard.
router.get(
  "/dashboard",
  requireAuth,
  allowRoles("telecaller"),
  getTelecallerDashboardController
);

// Get assigned leads.
router.get(
  "/assigned-leads",
  requireAuth,
  allowRoles("telecaller"),
  getTelecallerAssignedLeadsController
);

// Get telecaller follow-ups.
router.get(
  "/follow-ups",
  requireAuth,
  allowRoles("telecaller"),
  getTelecallerFollowUpsController
);

// Get existing colleges for filter.
router.get(
  "/colleges",
  requireAuth,
  allowRoles("telecaller"),
  getTelecallerCollegesController
);

export default router;
