
import { Router } from "express";
import { requireAuth } from "../auth/authMiddleware.mjs";
import {
  requireStudentProfileAccess,
  requireStudentProfileViewAccess,
} from "../students/studentAccessMiddleware.mjs";
import {
  getFamilyDetailsController,
  updateFamilyDetailsController,
} from "./familyController.mjs";

const router = Router({ mergeParams: true });

// View Family details only for owners and users with full visibility.
// College Admin with academic-only visibility cannot view Family details.
router.get(
  "/",
  requireAuth,
  requireStudentProfileViewAccess,
  (req, res, next) => {
    if (req.studentProfileVisibility === "academic") {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to view family details.",
      });
    }

    return next();
  },
  getFamilyDetailsController
);

// Only the Parent or Student who owns the profile can update Family details.
router.put(
  "/",
  requireAuth,
  requireStudentProfileAccess,
  updateFamilyDetailsController
);

export default router;
