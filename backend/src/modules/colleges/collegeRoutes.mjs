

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

import { requireAuth, allowRoles } from "../../middleware/authMiddleware.mjs";

const router = express.Router();

router.get("/", getPublishedCollegesController);

router.get(
  "/my-colleges",
  requireAuth,
  allowRoles("college_admin"),
  getMyCollegesController
);

router.get(
  "/admin/requests",
  requireAuth,
  allowRoles("super_admin"),
  getPendingCollegeRequestsController
);

router.get("/:collegeId", getCollegeByIdController);

router.post(
  "/",
  requireAuth,
  allowRoles("college_admin"),
  createCollegeController
);

router.patch(
  "/:collegeId/approve",
  requireAuth,
  allowRoles("super_admin"),
  approveCollegeController
);

router.patch(
  "/:collegeId/reject",
  requireAuth,
  allowRoles("super_admin"),
  rejectCollegeController
);

router.patch(
  "/:collegeId",
  requireAuth,
  allowRoles("college_admin"),
  updateCollegeController
);

export default router;
