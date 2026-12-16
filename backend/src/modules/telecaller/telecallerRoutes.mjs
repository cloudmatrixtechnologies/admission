
import express from "express";

import {
  getTelecallerDashboardController,
  getTelecallerAssignedLeadsController,
  getTelecallerFollowUpsController,
  getTelecallerCollegesController,
} from "./telecallerController.mjs";

import { requireAuth } from "../../middleware/requireAuth.mjs";
import { allowRoles } from "../../middleware/allowRoles.mjs";

const router = express.Router();

router.use(requireAuth);
router.use(allowRoles("telecaller"));

router.get(
  "/dashboard",
  getTelecallerDashboardController
);

router.get(
  "/assigned-leads",
  getTelecallerAssignedLeadsController
);

router.get(
  "/follow-ups",
  getTelecallerFollowUpsController
);

router.get(
  "/colleges",
  getTelecallerCollegesController
);

export default router;
