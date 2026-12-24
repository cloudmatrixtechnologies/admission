
import { Router } from "express";

import { requireAuth } from "../auth/authMiddleware.mjs";
import { allowRoles } from "../auth/roleMiddleware.mjs";

import {
  getLeadSummaryReportController,
  getTelecallerPerformanceReportController,
  getCollegeLeadReportController,
  getConsultationLeadReportController,
  getLeadConversionReportController,
  getFollowUpResultsReportController,
} from "./reportController.mjs";

const router = Router();

const reportRoles = [
  "superAdmin",
  "managerAdmin",
  "telecaller",
  "collegeAdmin",
  "consultationAdmin",
];

router.use(requireAuth);

// Lead summary report
router.get(
  "/summary",
  allowRoles(...reportRoles),
  getLeadSummaryReportController
);

// Super Admin and Manager Admin only
router.get(
  "/telecallerPerformance",
  allowRoles("superAdmin", "managerAdmin"),
  getTelecallerPerformanceReportController
);

// College lead report
router.get(
  "/collegeLeads",
  allowRoles("superAdmin", "managerAdmin", "collegeAdmin"),
  getCollegeLeadReportController
);

// Consultation lead report
router.get(
  "/consultationLeads",
  allowRoles("superAdmin", "managerAdmin", "consultationAdmin"),
  getConsultationLeadReportController
);

// Lead conversion report
router.get(
  "/conversion",
  allowRoles(...reportRoles),
  getLeadConversionReportController
);
// Follow-up results report
router.get(
  "/followUpResults",
  allowRoles("superAdmin", "managerAdmin", "telecaller"),
  getFollowUpResultsReportController
);

export default router;
