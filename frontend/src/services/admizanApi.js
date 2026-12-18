import { request } from "./apiClient";

// Auth -> /api/auth/...
export const loginWithMobile = ({ mobileNumber, mobileCountry = "IN", password }) =>
  request("/auth/login", {
    method: "POST",
    body: { mobileNumber, mobileCountry, password },
  });

export const loginSuperAdminWithMobile = ({ mobileNumber, mobileCountry = "IN", password }) =>
  request("/auth/superAdmin/login", {
    method: "POST",
    body: { mobileNumber, mobileCountry, password },
  });

export const fetchCurrentUser = () => request("/auth/me");

export const logoutSession = () =>
  request("/auth/logout", {
    method: "POST",
  });

// Super Admin -> /api/superAdmin/admins
export const createAdminAccountApi = (payload) =>
  request("/superAdmin/admins", {
    method: "POST",
    body: payload,
  });

// Leads -> adjust base prefix if mounted inside /students or /api/leads in your router
const LEADS_BASE = "/students/leads";

export const fetchLeadsApi = (filters = {}) => {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([key, val]) => {
    if (val !== undefined && val !== null && val !== "") {
      params.set(key, String(val));
    }
  });
  const qs = params.toString();
  return request(qs ? `${LEADS_BASE}?${qs}` : LEADS_BASE);
};

export const fetchLeadByIdApi = (leadId) => request(`${LEADS_BASE}/${leadId}`);

export const assignLeadTelecallerApi = (leadId, telecallerId) =>
  request(`${LEADS_BASE}/${leadId}/assign-telecaller`, {
    method: "PATCH",
    body: { telecallerId },
  });

export const shareLeadWithAdminApi = (leadId, { adminId, adminRole }) =>
  request(`${LEADS_BASE}/${leadId}/share`, {
    method: "PATCH",
    body: { adminId, adminRole },
  });

export const updateLeadCallStatusApi = (leadId, { callStatus, remarks }) =>
  request(`${LEADS_BASE}/${leadId}/call-status`, {
    method: "PATCH",
    body: { callStatus, remarks },
  });

export const addLeadFollowUpApi = (leadId, { followUpDate, notes }) =>
  request(`${LEADS_BASE}/${leadId}/follow-ups`, {
    method: "POST",
    body: { followUpDate, notes },
  });

export const reviewLeadApi = (leadId, { decision, remarks }) =>
  request(`${LEADS_BASE}/${leadId}/review`, {
    method: "PATCH",
    body: { decision, remarks },
  });