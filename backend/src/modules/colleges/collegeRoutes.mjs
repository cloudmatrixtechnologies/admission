
import express from "express";

import {
  createCollegeController,
  getPublishedCollegesController,
  getCollegeByIdController,
  getMyCollegesController,
  updateCollegeController,
  getPendingCollegeRequestsController,
  approveCollegeController,
  rejectCollegeController,
} from "./collegeController.mjs";

import {
  requireAuth,
  allowRoles,
} from "../../middleware/authMiddleware.mjs";

const router = express.Router();

// Get all published colleges
router.get("/", getPublishedCollegesController);

// Get college by ID
router.get("/:collegeId", getCollegeByIdController);

// Get logged-in college admin colleges
router.get(
  "/my-colleges",
  requireAuth,
  allowRoles("collegeAdmin"),
  getMyCollegesController
);

// Get pending college requests
router.get(
  "/admin/requests",
  requireAuth,
  allowRoles("superAdmin"),
  getPendingCollegeRequestsController
);

// Create college
router.post(
  "/",
  requireAuth,
  allowRoles("collegeAdmin"),
  createCollegeController
);

// Approve college
router.patch(
  "/:collegeId/approve",
  requireAuth,
  allowRoles("superAdmin"),
  approveCollegeController
);

// Reject college
router.patch(
  "/:collegeId/reject",
  requireAuth,

  allowRoles("superAdmin"),
  rejectCollegeController,
  allowRoles("super_admin"),
  rejectCollegeController,
  allowRoles("collegeAdmin"),
  getMyCollegesController

);

// Update college
router.patch(
  "/:collegeId",
  requireAuth,
  allowRoles("collegeAdmin"),
  updateCollegeController
);

export default router;
