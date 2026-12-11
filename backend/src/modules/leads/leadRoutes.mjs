

import { Router } from "express";

import { requireAuth } from "../auth/authMiddleware.mjs";
import { allowRoles } from "../auth/roleMiddleware.mjs";

import {
  createLeadController,
  getLeadsController,
  getLeadByIdController,
  assignLeadController,
  shareLeadController,
  updateLeadCallStatusController,
  addLeadFollowUpController,
  reviewLeadController,
} from "./leadController.mjs";

import {
  addLeadCallLogController,
} from "./addLeadCallLogController.mjs";

const router = Router();

// Create student or parent lead.
router.post(
  "/",
  requireAuth,
  allowRoles("parent", "student"),
  createLeadController
);

// View leads.
router.get(
  "/",
  requireAuth,
  allowRoles(
    "superAdmin",
    "managerAdmin",
    "telecaller",
    "collegeAdmin",
    "consultationAdmin"
  ),
  getLeadsController
);

// View individual lead.
router.get(
  "/:leadId",
  requireAuth,
  allowRoles(
    "superAdmin",
    "managerAdmin",
    "telecaller",
    "collegeAdmin",
    "consultationAdmin"
  ),
  getLeadByIdController
);

// Assign lead to telecaller.
router.patch(
  "/:leadId/assign-telecaller",
  requireAuth,
  allowRoles("managerAdmin"),
  assignLeadController
);

// Share lead with admin.
router.patch(
  "/:leadId/share",
  requireAuth,
  allowRoles("managerAdmin"),
  shareLeadController
);

// Update lead call status.
router.patch(
  "/:leadId/call-status",
  requireAuth,
  allowRoles("telecaller"),
  updateLeadCallStatusController
);

// Add individual call log.
router.post(
  "/:leadId/call-logs",
  requireAuth,
  allowRoles("telecaller"),
  addLeadCallLogController
);

// Add lead follow-up.
router.post(
  "/:leadId/follow-ups",
  requireAuth,
  allowRoles("telecaller"),
  addLeadFollowUpController
);

// Review lead.
router.patch(
  "/:leadId/review",
  requireAuth,
  allowRoles("collegeAdmin", "consultationAdmin"),
  reviewLeadController
);

export default router;
