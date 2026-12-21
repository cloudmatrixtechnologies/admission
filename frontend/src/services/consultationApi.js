import { request } from "./apiClient";

export const consultationApi = {
  getDashboard: () => request("/consultation/dashboard"),

  // Consultation Staff management (Consultation Admin)
  createStaff: (payload) =>
    request("/consultation/staff", { method: "POST", body: JSON.stringify(payload) }),
  getStaff: () => request("/consultation/staff"),
  updateStaff: (staffId, payload) =>
    request(`/consultation/staff/${staffId}`, { method: "PATCH", body: JSON.stringify(payload) }),
  deleteStaff: (staffId) =>
    request(`/consultation/staff/${staffId}`, { method: "DELETE" }),

  // Consultation Staff activation (OTP)
  activateStaff: (payload) =>
    request("/consultation/staff/activate", { method: "POST", body: JSON.stringify(payload) }),
};