
import { Router } from "express";

import { requireAuth } from "../auth/authMiddleware.mjs";
import { allowRoles } from "../auth/roleMiddleware.mjs";

import { createAdminController } from "./createAdminController.mjs";
import { updateAdminController } from "./updateAdminController.mjs";
import { updateAdminStatusController } from "./updateAdminStatusController.mjs";
import { updateAdminPermissionsController } from "./updateAdminPermissionsController.mjs";
import { listAdminsController } from "./listAdminsController.mjs";
import { getSuperAdminDashboardController } from "./getSuperAdminDashboardController.mjs";
const router = Router();

// Only Super Admin can create College Admin
// and Consultation Admin accounts.
router.post(
  "/admins",
  requireAuth,
  allowRoles("superAdmin"),
  createAdminController
);

router.get(
  "/dashboard",
  requireAuth,
  allowRoles("superAdmin"),
  getSuperAdminDashboardController
);

router.patch(
  "/admins/:adminId",
  requireAuth,
  allowRoles("superAdmin"),
  updateAdminController
);
router.patch(
  "/admins/:adminId/status",
  requireAuth,
  allowRoles("superAdmin"),
  updateAdminStatusController
);
router.patch(
  "/admins/:adminId/permissions",
  requireAuth,
  allowRoles("superAdmin"),
  updateAdminPermissionsController
);
router.get(
  "/admins",
  requireAuth,
  allowRoles("superAdmin", "managerAdmin"),
  listAdminsController
);

export default router;