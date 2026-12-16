import { request } from "./apiClient.js";

// Create telecaller
export async function createTelecaller(telecallerData) {
  return request("/managerAdmin/telecallers", {
    method: "POST",
    body: telecallerData,
  });
}

// Get telecaller list
export async function getTelecallers() {
  return request("/managerAdmin/telecallers");
}

// Get manager dashboard
export async function getManagerDashboard() {
  return request("/managerAdmin/dashboard");
}

// Get unassigned leads
export async function getUnassignedLeads() {
  return request("/managerAdmin/unassigned-leads");
}

// Get assigned leads
export async function getAssignedLeads() {
  return request("/managerAdmin/assigned-leads");
}

// Assign multiple leads
export async function assignLeads(leadIds, telecallerId) {
  return request("/managerAdmin/assign-leads", {
    method: "PATCH",
    body: { leadIds, telecallerId },
  });
}

// Get call activity
export async function getCallActivity(filters = {}) {
  const queryParams = new URLSearchParams();

  if (filters.telecallerId) {
    queryParams.set("telecallerId", filters.telecallerId);
  }

  if (filters.outcome) {
    queryParams.set("outcome", filters.outcome);
  }

  const queryString = queryParams.toString();

  return request(
    `/managerAdmin/call-activity${queryString ? `?${queryString}` : ""}`
  );
}

// Get follow-ups
export async function getFollowUps(filters = {}) {
  const queryParams = new URLSearchParams();

  if (filters.telecallerId) {
    queryParams.set("telecallerId", filters.telecallerId);
  }

  if (filters.status) {
    queryParams.set("status", filters.status);
  }

  const queryString = queryParams.toString();

  return request(
    `/managerAdmin/follow-ups${queryString ? `?${queryString}` : ""}`
  );
}

// Update follow-up
export async function updateFollowUp(leadId, followUpId, followUpData) {
  return request(
    `/managerAdmin/leads/${leadId}/follow-ups/${followUpId}`,
    {
      method: "PATCH",
      body: followUpData,
    }
  );
}

const managerAdminApi = {
  createTelecaller,
  getTelecallers,
  getManagerDashboard,
  getUnassignedLeads,
  getAssignedLeads,
  assignLeads,
  getCallActivity,
  getFollowUps,
  updateFollowUp,
};

export default managerAdminApi;