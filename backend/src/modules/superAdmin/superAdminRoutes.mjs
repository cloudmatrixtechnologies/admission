
import { Router } from "express";

import { requireAuth } from "../auth/authMiddleware.mjs";
import { allowRoles } from "../auth/roleMiddleware.mjs";

import { createAdminController } from "./createAdminController.mjs";

const router = Router();

// Only Super Admin can create College Admin
// and Consultation Admin accounts.
router.post(
  "/admins",
  requireAuth,
  allowRoles("superAdmin"),
  createAdminController
);

export default router;