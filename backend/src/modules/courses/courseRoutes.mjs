
import { Router } from "express";

import { requireAuth } from "../auth/authMiddleware.mjs";
import { allowRoles } from "../auth/roleMiddleware.mjs";

import {
  createCourseController,
  getActiveCoursesController,
  getCourseByIdController,
  getAllCoursesController,
  updateCourseController,
  deleteCourseController,
} from "./courseController.mjs";

const router = Router();

// Admin routes
router.get(
  "/admin/all",
  requireAuth,
  allowRoles("superAdmin"),
  getAllCoursesController
);

router.post(
  "/",
  requireAuth,
  allowRoles("superAdmin"),
  createCourseController
);

router.patch(
  "/:courseId",
  requireAuth,
  allowRoles("superAdmin"),
  updateCourseController
);

router.delete(
  "/:courseId",
  requireAuth,
  allowRoles("superAdmin"),
  deleteCourseController
);

// Public routes
router.get("/", getActiveCoursesController);
router.get("/:courseId", getCourseByIdController);

export default router;
