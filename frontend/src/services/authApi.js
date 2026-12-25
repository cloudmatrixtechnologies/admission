// src/services/authApi.js
import {
  LOGIN_PATHS,
  getJson,
  postJson,
  markSessionActive,
  logoutSession,
  requestPasswordResetOtp,
  verifyPasswordResetOtp,
  resetStudentPassword,
} from "./authService";

export const authApi = {
  async login(role, { mobileNumber, mobileCountry = "IN", password }) {
    const endpoint = LOGIN_PATHS[role] || "/auth/login";
    const result = await postJson(endpoint, {
      mobileNumber: String(mobileNumber || "").trim(),
      mobileCountry: mobileCountry || "IN",
      password,
    });

    if (result?.success !== false) {
      markSessionActive(true);
    }

    return result;
  },

  // OTP
  requestOtp: (payload) => postJson("/auth/otp/request", payload),
  verifyOtp: (payload) => postJson("/auth/otp/verify", payload),
  requestPasswordResetOtp,
  verifyPasswordResetOtp,

  // Session & user (includes aliases so both old and new callers work)
  getMe: () => getJson("/auth/me"),
  me: () => getJson("/auth/me"),
  refresh: () => postJson("/auth/refresh", {}),
  pingActivity: () => postJson("/auth/activity", {}),
  activity: () => postJson("/auth/activity", {}),
  logout: () => logoutSession(),

  // Password management
  changePassword: (payload) => postJson("/auth/change-password", payload),
  resetPassword: (payload) => resetStudentPassword(payload),

  // Mobile number change
  requestMobileChange: (payload) =>
    postJson("/auth/mobile-change/request", payload),
  verifyMobileChange: (payload) =>
    postJson("/auth/mobile-change/verify", payload),
  confirmMobileChange: (payload) =>
    postJson("/auth/mobile-change/confirm", payload),
};

export default authApi;