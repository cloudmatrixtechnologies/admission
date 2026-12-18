
import express from "express";

import {
  createApplicationController,
  getAllApplicationsController,
  getMyApplicationsController,
  getApplicationByIdController,
  updateApplicationStatusController,
  getCollegeApplicationsController,
} from "./applicationController.mjs";

import { requireAuth } from "../auth/authMiddleware.mjs";
import { allowRoles } from "../auth/roleMiddleware.mjs";
import { requirePasswordChanged } from "../auth/requirePasswordChanged.mjs";

const router = express.Router();

// Create application.
router.post(
  "/",
  requireAuth,
  requirePasswordChanged,
  allowRoles("student", "parent", "telecaller", "superAdmin"),
  createApplicationController
);

// Get all applications - Super Admin.
router.get(
  "/admin/all",
  requireAuth,
  requirePasswordChanged,
  allowRoles("superAdmin"),
  getAllApplicationsController
);

// Get applications for a student.
router.get(
  "/student/:studentId",
  requireAuth,
  requirePasswordChanged,
  allowRoles("student", "parent", "superAdmin"),
  getMyApplicationsController
);

// Get applications for a college.
router.get(
  "/college/:collegeId",
  requireAuth,
  requirePasswordChanged,
  allowRoles("collegeAdmin", "superAdmin"),
  getCollegeApplicationsController
);

// Update application status.
router.patch(
  "/:applicationId/status",
  requireAuth,
  requirePasswordChanged,
  allowRoles("collegeAdmin", "superAdmin"),
  updateApplicationStatusController
);

// Get application details.
router.get(
  "/:applicationId",
  requireAuth,
  requirePasswordChanged,
  allowRoles("student", "parent", "telecaller", "collegeAdmin", "superAdmin"),
  getApplicationByIdController
);

export default router;
