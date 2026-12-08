
import { Router } from "express";

import { requireAuth } from "../auth/authMiddleware.mjs";
import { allowRoles } from "../auth/roleMiddleware.mjs";

import {
  getLeadSummaryReportController,
  getTelecallerPerformanceReportController,
  getCollegeLeadReportController,
  getConsultationLeadReportController,
  getLeadConversionReportController,
} from "./reportController.mjs";

const router = Router();

const reportRoles = [
  "super_admin",
  "manager_admin",
  "telecaller",
  "college_admin",
  "consultation_admin",
];

router.use(requireAuth);

router.get(
  "/summary",
  allowRoles(...reportRoles),
  getLeadSummaryReportController
);

router.get(
  "/telecaller-performance",
  allowRoles(...reportRoles),
  getTelecallerPerformanceReportController
);

router.get(
  "/college-leads",
  allowRoles("super_admin", "manager_admin", "college_admin"),
  getCollegeLeadReportController
);

router.get(
  "/consultation-leads",
  allowRoles("super_admin", "manager_admin", "consultation_admin"),
  getConsultationLeadReportController
);

router.get(
  "/conversion",
  allowRoles(...reportRoles),
  getLeadConversionReportController
);

export default router;
