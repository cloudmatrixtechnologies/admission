import { request } from "./apiClient";

const BASE = "/manager";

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

export const managerAdminApi = {
  // Telecaller management
  createTelecaller(payload) {
    return request(`${BASE}/telecallers`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  getTelecallers(params = {}) {
    return request(`${BASE}/telecallers${toQueryString(params)}`, {
      method: "GET",
    });
  },

  // Manager dashboard
  getDashboard(params = {}) {
    return request(`${BASE}/dashboard${toQueryString(params)}`, {
      method: "GET",
    });
  },

  // Lead management
  getUnassignedLeads(params = {}) {
    return request(`${BASE}/unassigned-leads${toQueryString(params)}`, {
      method: "GET",
    });
  },

  getAssignedLeads(params = {}) {
    return request(`${BASE}/assigned-leads${toQueryString(params)}`, {
      method: "GET",
    });
  },

  assignLeads(payload) {
    return request(`${BASE}/assign-leads`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
  },

  // Call activity
  getCallActivity(params = {}) {
    return request(`${BASE}/call-activity${toQueryString(params)}`, {
      method: "GET",
    });
  },

  // Follow-up activity
  getFollowUps(params = {}) {
    return request(`${BASE}/follow-ups${toQueryString(params)}`, {
      method: "GET",
    });
  },

  updateFollowUpActivity(leadId, followUpId, payload) {
    return request(`${BASE}/leads/${leadId}/follow-ups/${followUpId}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
  },
};

export const {
  createTelecaller,
  getTelecallers,
  getDashboard,
  getUnassignedLeads,
  getAssignedLeads,
  assignLeads,
  getCallActivity,
  getFollowUps,
  updateFollowUpActivity,
} = managerAdminApi;