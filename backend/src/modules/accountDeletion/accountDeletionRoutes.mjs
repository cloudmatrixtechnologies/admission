
import { Router } from "express";
import rateLimit from "express-rate-limit";

import { requireAuth } from "../auth/authMiddleware.mjs";

import {
  requestAccountDeletion,
  requestAccountDeletionOtp,
  confirmAccountDeletion,
  cancelAccountDeletion,
} from "./accountDeletionController.mjs";

const router = Router();

// Limit initial deletion requests.
const deletionRequestLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many account-deletion requests. Please try again later.",
  },
});

// Limit OTP requests.
const deletionOtpRequestLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many account-deletion OTP requests. Please try again later.",
  },
});

// Limit final confirmation attempts.
const deletionConfirmationLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many account-deletion confirmation attempts. Please try again later.",
  },
});

// Limit cancellation requests.
const deletionCancellationLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many account-deletion cancellation attempts. Please try again later.",
  },
});

// Create an initial deletion request.
router.post(
  "/request",
  deletionRequestLimiter,
  requireAuth,
  requestAccountDeletion
);

// Request OTP for final deletion confirmation.
router.post(
  "/otp/request",
  deletionOtpRequestLimiter,
  requireAuth,
  requestAccountDeletionOtp
);

// Confirm deletion using current password and OTP.
router.post(
  "/confirm",
  deletionConfirmationLimiter,
  requireAuth,
  confirmAccountDeletion
);

// Cancel a pending deletion request.
router.post(
  "/cancel",
  deletionCancellationLimiter,
  requireAuth,
  cancelAccountDeletion
);

export default router;
