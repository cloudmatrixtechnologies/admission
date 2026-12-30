import { Router } from "express";
import rateLimit from "express-rate-limit";
import { RedisStore } from "rate-limit-redis";

import { getValkeyClient } from "../../config/valkey.mjs";

import {
    requestOtp,
    verifyOtpController,
} from "./authController.mjs";

import { resetPasswordController } from "./resetPasswordController.mjs";
import { registerController } from "./registrationController.mjs";
import { loginController } from "./loginController.mjs";
import { superAdminLoginController } from "./superAdminLoginController.mjs";
import { managerAdminLoginController } from "./adminLoginController.mjs";
import { telecallerLoginController } from "./adminLoginController.mjs";
import { collegeAdminLoginController } from "./adminLoginController.mjs";
import { consultationAdminLoginController } from "./adminLoginController.mjs";
import { consultationStaffLoginController } from "./adminLoginController.mjs";
import { refreshController } from "./refreshController.mjs";
import { requireAuth } from "./authMiddleware.mjs";
import { changePasswordController } from "./changePasswordController.mjs";

import {
    requestMobileChangeOtp,
    verifyMobileChangeOtp,
    confirmMobileChange,
} from "./mobileChangeController.mjs";

import {
    revokeSession,
    updateSessionActivity,
} from "./sessionService.mjs";

const router = Router();

// Shared authentication rate-limit store.
// Production uses the existing Valkey cluster.
// Development and test environments use the default memory store.
const createAuthRateLimitStore = (name) => {
    if (process.env.NODE_ENV !== "production") {
        return undefined;
    }

    return new RedisStore({
        prefix: `admizan:auth-ratelimit:${name}:`,
        sendCommandCluster: ({ key, isReadOnly, command }) =>
            getValkeyClient().sendCommand(
                key,
                isReadOnly,
                command
            ),
    });
};

const otpRequestLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 5,
    standardHeaders: true,
    legacyHeaders: false,
    store: createAuthRateLimitStore("otp-request"),
    passOnStoreError: false,
    message: {
        success: false,
        message: "Too many OTP requests. Please try again later.",
    },
});

const otpVerifyLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: true,
    legacyHeaders: false,
    store: createAuthRateLimitStore("otp-verify"),
    passOnStoreError: false,
    message: {
        success: false,
        message: "Too many OTP verification attempts. Please try again later.",
    },
});

const registrationLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 5,
    standardHeaders: true,
    legacyHeaders: false,
    store: createAuthRateLimitStore("registration"),
    passOnStoreError: false,
    message: {
        success: false,
        message: "Too many registration attempts. Please try again later.",
    },
});

const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 30,
    skipSuccessfulRequests: true,
    standardHeaders: true,
    legacyHeaders: false,
    store: createAuthRateLimitStore("login"),
    passOnStoreError: false,
});

const superAdminLoginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 30,
    skipSuccessfulRequests: true,
    standardHeaders: true,
    legacyHeaders: false,
    store: createAuthRateLimitStore("super-admin-login"),
    passOnStoreError: false,
});

const refreshLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: true,
    legacyHeaders: false,
    store: createAuthRateLimitStore("refresh"),
    passOnStoreError: false,
    message: {
        success: false,
        message: "Too many refresh attempts. Please try again later.",
    },
});

const changePasswordLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 5,
    standardHeaders: true,
    legacyHeaders: false,
    store: createAuthRateLimitStore("change-password"),
    passOnStoreError: false,
    message: {
        success: false,
        message: "Too many password change attempts. Please try again later.",
    },
});

const resetPasswordLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 5,
    standardHeaders: true,
    legacyHeaders: false,
    store: createAuthRateLimitStore("reset-password"),
    passOnStoreError: false,
    message: {
        success: false,
        message: "Too many password reset attempts. Please try again later.",
    },
});

// Limit mobile-number change confirmation attempts.
const mobileChangeConfirmLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 5,
    standardHeaders: true,
    legacyHeaders: false,
    store: createAuthRateLimitStore("mobile-change-confirm"),
    passOnStoreError: false,
    message: {
        success: false,
        message: "Too many mobile-number change attempts. Please try again later.",
    },
});

// Clear both authentication cookies.
function clearAuthCookies(res) {
    const isProduction = process.env.NODE_ENV === "production";

    res.clearCookie("token", {
        httpOnly: true,
        secure: isProduction,
        sameSite: "lax",
        path: "/",
    });

    res.clearCookie("refreshToken", {
        httpOnly: true,
        secure: isProduction,
        sameSite: "lax",
        path: "/api/auth/refresh",
    });
}

// Public OTP routes
router.post("/otp/request", otpRequestLimiter, requestOtp);
router.post("/otp/verify", otpVerifyLimiter, verifyOtpController);

// Authenticated mobile-number change routes
router.post(
    "/mobile-change/request",
    requireAuth,
    otpRequestLimiter,
    requestMobileChangeOtp
);

router.post(
    "/mobile-change/verify",
    requireAuth,
    otpVerifyLimiter,
    verifyMobileChangeOtp
);

router.post(
    "/mobile-change/confirm",
    requireAuth,
    mobileChangeConfirmLimiter,
    confirmMobileChange
);

// Registration and login
router.post("/register", registrationLimiter, registerController);
router.post("/login", loginLimiter, loginController);

router.post(
    "/superAdmin/login",
    superAdminLoginLimiter,
    superAdminLoginController
);

// Manager Admin Login
router.post(
    "/managerAdmin/login",
    loginLimiter,
    managerAdminLoginController
);

// Telecaller Login
router.post(
    "/telecaller/login",
    loginLimiter,
    telecallerLoginController
);

// College Admin Login
router.post(
    "/collegeAdmin/login",
    loginLimiter,
    collegeAdminLoginController
);

// Consultation Admin Login
router.post(
    "/consultationAdmin/login",
    loginLimiter,
    consultationAdminLoginController
);

// Consultation Staff Login
router.post(
    "/consultationStaff/login",
    loginLimiter,
    consultationStaffLoginController
);

// Session refresh
router.post("/refresh", refreshLimiter, refreshController);

// Authenticated user
router.get("/me", requireAuth, (req, res) => {
    return res.status(200).json({
        success: true,
        message: "Authenticated user retrieved successfully.",
        user: req.user,
    });
});

// Update meaningful activity for the current authenticated session.
router.post("/activity", requireAuth, async (req, res) => {
    try {
        const session = await updateSessionActivity(
  req.sessionId,
  req.user.role
);

        if (!session) {
            await revokeSession(req.sessionId);

            clearAuthCookies(res);

            return res.status(401).json({
                success: false,
                message: "Your session has expired. Please log in again.",
            });
        }

        return res.status(200).json({
            success: true,
            message: "Session activity updated successfully.",
        });
    } catch (error) {
        console.error("Session activity update failed:", error.message);

        return res.status(500).json({
            success: false,
            message: "Unable to update session activity.",
        });
    }
});

// Change password for the authenticated user.
router.post(
    "/change-password",
    requireAuth,
    changePasswordLimiter,
    changePasswordController
);

// Password recovery
router.post(
    "/reset-password",
    resetPasswordLimiter,
    resetPasswordController
);

// Secure logout: revoke only the current device's session.
router.post("/logout", requireAuth, async (req, res) => {
    try {
        await revokeSession(req.sessionId);

        clearAuthCookies(res);

        return res.status(200).json({
            success: true,
            message: "Logged out successfully.",
        });
    } catch (error) {
        console.error("Logout failed:", error.message);

        clearAuthCookies(res);

        return res.status(500).json({
            success: false,
            message: "Unable to complete logout. Please try again.",
        });
    }
});

export default router;