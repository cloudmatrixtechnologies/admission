// src/services/telecallerApi.js
import { request } from "./apiClient";

const BASE = "/telecaller";

function toQueryString(params = {}) {
  const searchParams = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      searchParams.set(key, String(value));
    }
  });
  const qs = searchParams.toString();
  return qs ? `?${qs}` : "";
}

function extractList(response, keys = []) {
  if (Array.isArray(response)) return response;
  if (Array.isArray(response?.data)) return response.data;
  for (const key of keys) {
    if (Array.isArray(response?.data?.[key])) return response.data[key];
    if (Array.isArray(response?.[key])) return response[key];
  }
  return [];
}

export const telecallerApi = {
  // GET /api/telecaller/dashboard
  getDashboard: async () => {
    const response = await request(`${BASE}/dashboard`, { method: "GET" });
    return response?.data ?? response;
  },

  // GET /api/telecaller/assigned-leads?callStatus=...&collegeId=...
  getAssignedLeads: async (params = {}) => {
    const response = await request(
      `${BASE}/assigned-leads${toQueryString(params)}`,
      { method: "GET" }
    );
    return extractList(response, ["leads"]);
  },

  // GET /api/telecaller/follow-ups?status=...&timeSlot=...
  getFollowUps: async (params = {}) => {
    const response = await request(
      `${BASE}/follow-ups${toQueryString(params)}`,
      { method: "GET" }
    );
    return extractList(response, ["followUps", "followups"]);
  },

  // GET /api/telecaller/colleges
  getColleges: async () => {
    const response = await request(`${BASE}/colleges`, { method: "GET" });
    return extractList(response, ["colleges"]);
  },
};

export const {
  getDashboard,
  getAssignedLeads,
  getFollowUps,
  getColleges,
} = telecallerApi;

export default telecallerApi;