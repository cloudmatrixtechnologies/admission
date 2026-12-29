import { Router } from "express";

import { requireAuth } from "../auth/authMiddleware.mjs";
import { allowRoles } from "../auth/roleMiddleware.mjs";
import { requireStaffPermission } from "../auth/staffPermissionMiddleware.mjs";

import {
  createLeadController,
  getLeadsController,
  getLeadByIdController,
  assignLeadController,
  shareLeadController,
  updateLeadCallStatusController,
  addLeadFollowUpController,
  updateLeadFollowUpStatusController,
  getTelecallerCallHistoryController,
  reviewLeadController,
} from "./leadController.mjs";

import { addLeadCallLogController } from "./addLeadCallLogController.mjs";

const router = Router();

// Create lead - Parent / Student
router.post(
  "/",
  requireAuth,
  allowRoles("parent", "student"),
  createLeadController
);

// Get leads - College Staff needs viewLeads permission
router.get(
  "/",
  requireAuth,
  allowRoles(
    "superAdmin",
    "managerAdmin",
    "telecaller",
    "collegeAdmin",
    "collegeStaff",
   "consultationAdmin",
    "consultationStaff"
  ),
  requireStaffPermission("viewLeads"),
  getLeadsController
);

// Telecaller call history
router.get(
  "/call-history",
  requireAuth,
  allowRoles("telecaller"),
  getTelecallerCallHistoryController
);

// Get single lead - College Staff needs viewLeads permission
router.get(
  "/:leadId",
  requireAuth,
  allowRoles(
    "superAdmin",
    "managerAdmin",
    "telecaller",
    "collegeAdmin",
    "collegeStaff",
    "consultationAdmin",
    "consultationStaff"
  ),
  requireStaffPermission("viewLeads"),
  getLeadByIdController
);

// Assign lead to telecaller
router.patch(
  "/:leadId/assign-telecaller",
  requireAuth,
 allowRoles("superAdmin", "managerAdmin"),
  assignLeadController
);

// Share lead with admin
router.patch(
  "/:leadId/share",
  requireAuth,
  allowRoles("superAdmin", "managerAdmin"),
  shareLeadController
);

// Update telecaller call status
router.patch(
  "/:leadId/call-status",
  requireAuth,
  allowRoles("telecaller"),
  updateLeadCallStatusController
);

// Add call log
router.post(
  "/:leadId/call-logs",
  requireAuth,
  allowRoles("telecaller"),
  addLeadCallLogController
);

// Add follow-up
router.post(
  "/:leadId/follow-ups",
  requireAuth,
  allowRoles("telecaller"),
  addLeadFollowUpController
);

// Update follow-up status
router.patch(
  "/:leadId/follow-ups/:followUpId/status",
  requireAuth,
  allowRoles("telecaller"),
  updateLeadFollowUpStatusController
);
// Review lead - College Admin, College Staff and Consultation roles.
router.patch(
  "/:leadId/review",
  requireAuth,
  allowRoles(
    "collegeAdmin",
    "collegeStaff",
    "consultationAdmin",
    "consultationStaff"
  ),
  requireStaffPermission("updateLeads"),
  reviewLeadController
);


export default router;