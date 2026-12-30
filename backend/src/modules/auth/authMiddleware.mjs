
import jwt from "jsonwebtoken";
import mongoose from "mongoose";

import User from "../users/userModel.mjs";
import Session from "./sessionModel.mjs";

import {
  getSessionExpiryReason,
  revokeSession,
} from "./sessionService.mjs";

const JWT_ISSUER = "admission-panel-api";
const JWT_AUDIENCE = "admission-panel-client";

// Clear only the access cookie when cookie auth was used.
function clearAccessCookie(res, shouldClear) {
  if (!shouldClear) return;

  const isProduction = process.env.NODE_ENV === "production";

  res.clearCookie("token", {
    httpOnly: true,
    secure: isProduction,
    sameSite: "lax",
    path: "/",
  });
}

// Clear both cookies when the database session is no longer valid.
function clearAuthCookies(res, shouldClear) {
  if (!shouldClear) return;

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

// Extract access token.
function extractAccessToken(req) {
  const authHeader = req.headers?.authorization;

  if (typeof authHeader === "string" && authHeader.startsWith("Bearer ")) {
    const bearerToken = authHeader.slice(7).trim();

    if (bearerToken) {
      return { token: bearerToken, isCookieAuth: false };
    }
  }

  if (req.cookies?.token) {
    return { token: req.cookies.token, isCookieAuth: true };
  }

  return { token: null, isCookieAuth: false };
}

export async function requireAuth(req, res, next) {
  let isCookieAuth = false;

  try {
    // 1. Read access token.
    const extracted = extractAccessToken(req);
    const token = extracted.token;
    isCookieAuth = extracted.isCookieAuth;

    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Authentication required. Please log in.",
      });
    }

    // 2. Check JWT secret.
    const secret = process.env.JWT_SECRET;

    if (!secret || secret.length < 32) {
      console.error("JWT_SECRET is missing or too short.");

      return res.status(500).json({
        success: false,
        message: "Authentication service is temporarily unavailable.",
      });
    }

    // 3. Verify JWT.
    const payload = jwt.verify(token, secret, {
      issuer: JWT_ISSUER,
      audience: JWT_AUDIENCE,
      algorithms: ["HS256"],
    });

    // 4. Validate JWT fields.
    if (
      typeof payload === "string" ||
      typeof payload.sub !== "string" ||
      typeof payload.role !== "string" ||
      typeof payload.sid !== "string" ||
      !mongoose.isValidObjectId(payload.sub) ||
      !mongoose.isValidObjectId(payload.sid)
    ) {
      clearAccessCookie(res, isCookieAuth);

      return res.status(401).json({
        success: false,
        message: "Invalid authentication token. Please log in again.",
      });
    }

    // 5. Find exact session.
    const session = await Session.findOne({
      _id: payload.sid,
      user: payload.sub,
    });

    if (!session) {
      clearAuthCookies(res, isCookieAuth);

      return res.status(401).json({
        success: false,
        message: "Your session is invalid. Please log in again.",
      });
    }

    // 6. Find and validate user.
    const user = await User.findById(payload.sub).select(
      "_id mobileNumber role status mobileVerifiedAt mustChangePassword permissions"
    );

    if (
      !user ||
      user.status !== "active" ||
      !user.mobileVerifiedAt ||
      user.role !== payload.role
    ) {
      await revokeSession(session._id);
      clearAuthCookies(res, isCookieAuth);

      return res.status(401).json({
        success: false,
        message: "Your session is invalid. Please log in again.",
      });
    }

    // 7. Check session expiry.
    const expiryReason = getSessionExpiryReason(session);

    if (expiryReason) {
      if (expiryReason !== "SESSION_REVOKED") {
        await revokeSession(session._id);
      }

      clearAuthCookies(res, isCookieAuth);

      return res.status(401).json({
        success: false,
        message: "Your session has expired. Please log in again.",
      });
    }

    // 8. Load staff permissions.
    let staffPermissions = {};

    if (
      ["collegeStaff", "consultationStaff"].includes(user.role)
    ) {
      staffPermissions = user.permissions || {};
    }

    // 9. Attach authenticated information.
    req.user = {
      id: user._id.toString(),
      mobileNumber: user.mobileNumber,
      role: user.role,
      permissions: staffPermissions,
      mustChangePassword: user.mustChangePassword,
    };

    req.sessionId = session._id.toString();

    // Meaningful activity is handled by the separate activity endpoint.
    return next();
  } catch (error) {
    if (
      ["TokenExpiredError", "JsonWebTokenError", "NotBeforeError"].includes(
        error.name
      )
    ) {
      clearAccessCookie(res, isCookieAuth);

      return res.status(401).json({
        success: false,
        message: "Invalid or expired session. Please log in again.",
      });
    }

    return next(error);
  }
}
