import { request } from "./apiClient";

const BASE = import.meta.env?.VITE_CONSULTATION_BASE || "/consultationAdmin";
const FALLBACK_BASE = BASE === "/consultationAdmin" ? "/consultation" : null;

async function requestWithPrefixFallback(path, options = {}) {
  try {
    return await request(`${BASE}${path}`, options);
  } catch (err) {
    if (err?.status === 404 && FALLBACK_BASE) {
      return request(`${FALLBACK_BASE}${path}`, options);
    }
    throw err;
  }
}

export const consultationApi = {
  getDashboard: () => requestWithPrefixFallback("/dashboard", { method: "GET" }),
  createStaff: (payload) =>
    requestWithPrefixFallback("/staff", { method: "POST", body: payload }),
  getStaff: () => requestWithPrefixFallback("/staff", { method: "GET" }),
  updateStaff: (staffId, payload) =>
    requestWithPrefixFallback(`/staff/${staffId}`, {
      method: "PATCH",
      body: payload,
    }),
  deleteStaff: (staffId) =>
    requestWithPrefixFallback(`/staff/${staffId}`, { method: "DELETE" }),
  activateStaff: (payload) =>
    requestWithPrefixFallback("/staff/activate", {
      method: "POST",
      body: payload,
    }),
};

export const {
  getDashboard,
  createStaff,
  getStaff,
  updateStaff,
  deleteStaff,
  activateStaff,
} = consultationApi;

export default consultationApi;