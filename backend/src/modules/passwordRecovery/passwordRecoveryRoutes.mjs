
import { Router } from "express";
import rateLimit from "express-rate-limit";

import {
  requestOtp,
  verifyOtpController,
  resetPasswordController,
} from "./passwordRecoveryController.mjs";

const router = Router();

const otpRequestLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
});

const otpVerifyLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
});

const resetPasswordLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
});

// Request OTP
router.post(
  "/request-otp",
  otpRequestLimiter,
  (req, res, next) => {
    req.body.purpose = "passwordReset";
    return requestOtp(req, res, next);
  }
);

// Verify OTP
router.post(
  "/verify-otp",
  otpVerifyLimiter,
  (req, res, next) => {
    req.body.purpose = "passwordReset";
    return verifyOtpController(req, res, next);
  }
);

// Reset password
router.post(
  "/reset-password",
  resetPasswordLimiter,
  resetPasswordController
);

export default router;
