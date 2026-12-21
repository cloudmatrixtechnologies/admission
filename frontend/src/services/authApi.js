import { request } from "./apiClient";

const LOGIN_PATHS = {
  student: "/auth/login",
  superAdmin: "/auth/superAdmin/login",
  managerAdmin: "/auth/managerAdmin/login",
  telecaller: "/auth/telecaller/login",
  collegeAdmin: "/auth/collegeAdmin/login",
  collegeStaff: "/auth/collegeStaff/login",
  consultationAdmin: "/auth/consultationAdmin/login",
  consultationStaff: "/auth/consultationStaff/login",
};

export const authApi = {
  login(role, { mobileNumber, mobileCountry = "IN", password }) {
    const endpoint = LOGIN_PATHS[role] || "/auth/login";
    return request(endpoint, {
      method: "POST",
      body: JSON.stringify({ mobileNumber, mobileCountry, password }),
    });
  },
  requestOtp: (payload) =>
    request("/auth/otp/request", { method: "POST", body: JSON.stringify(payload) }),
  verifyOtp: (payload) =>
    request("/auth/otp/verify", { method: "POST", body: JSON.stringify(payload) }),
  getMe: () => request("/auth/me"),
  refresh: () => request("/auth/refresh", { method: "POST" }),
  pingActivity: () => request("/auth/activity", { method: "POST" }),
  changePassword: (payload) =>
    request("/auth/change-password", { method: "POST", body: JSON.stringify(payload) }),
  resetPassword: (payload) =>
    request("/auth/reset-password", { method: "POST", body: JSON.stringify(payload) }),
  logout: () => request("/auth/logout", { method: "POST" }),
};