import { request } from "./apiClient";

const BASE = "/managerAdmin";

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
    if (Array.isArray(response?.[key])) return response[key];
    if (Array.isArray(response?.data?.[key])) return response.data[key];
  }
  return [];
}

export const managerAdminApi = {
  // POST /api/managerAdmin/telecallers
  // Strict schema: { fullName, mobileNumber, mobileCountry, passwordMode, password? }
  createTelecaller(payload = {}) {
    const passwordMode = payload.passwordMode === "manual" ? "manual" : "auto";
    const cleanPayload = {
      fullName: String(payload.fullName || "").trim(),
      mobileNumber: String(payload.mobileNumber || "").trim(),
      mobileCountry: String(payload.mobileCountry || "IN").trim().toUpperCase(),
      passwordMode,
      ...(passwordMode === "manual" ? { password: payload.password } : {}),
    };

    return request(`${BASE}/telecallers`, {
      method: "POST",
      body: cleanPayload,
    });
  },

  // GET /api/managerAdmin/telecallers
  async getTelecallers(params = {}) {
    try {
      const response = await request(
        `${BASE}/telecallers${toQueryString(params)}`,
        {
          method: "GET",
        }
      );
      return extractList(response, ["telecallers", "users"]);
    } catch (err) {
      if (err?.status === 404 || err?.status === 401) return [];
      throw err;
    }
  },

  // GET /api/managerAdmin/college-admins
  async getCollegeAdmins(params = {}) {
    try {
      const response = await request(
        `${BASE}/college-admins${toQueryString(params)}`,
        {
          method: "GET",
        }
      );
      return extractList(response, ["admins", "collegeAdmins", "users"]);
    } catch (err) {
      if (err?.status === 404 || err?.status === 401 || err?.status === 403) {
        return [];
      }
      throw err;
    }
  },

  // GET /api/managerAdmin/consultation-admins
  async getConsultationAdmins(params = {}) {
    try {
      const response = await request(
        `${BASE}/consultation-admins${toQueryString(params)}`,
        {
          method: "GET",
        }
      );
      return extractList(response, ["admins", "consultationAdmins", "users"]);
    } catch (err) {
      if (err?.status === 404 || err?.status === 401 || err?.status === 403) {
        return [];
      }
      throw err;
    }
  },

  // GET /api/managerAdmin/dashboard
  getDashboard(params = {}) {
    return request(`${BASE}/dashboard${toQueryString(params)}`, {
      method: "GET",
    });
  },

  // GET /api/managerAdmin/unassigned-leads
  getUnassignedLeads(params = {}) {
    return request(`${BASE}/unassigned-leads${toQueryString(params)}`, {
      method: "GET",
    });
  },

  // GET /api/managerAdmin/assigned-leads
  getAssignedLeads(params = {}) {
    return request(`${BASE}/assigned-leads${toQueryString(params)}`, {
      method: "GET",
    });
  },

  // PATCH /api/managerAdmin/assign-leads
  assignLeads(payload) {
    return request(`${BASE}/assign-leads`, {
      method: "PATCH",
      body: payload,
    });
  },

  // GET /api/managerAdmin/call-activity
  getCallActivity(params = {}) {
    return request(`${BASE}/call-activity${toQueryString(params)}`, {
      method: "GET",
    });
  },

  // GET /api/managerAdmin/follow-ups
  getFollowUps(params = {}) {
    return request(`${BASE}/follow-ups${toQueryString(params)}`, {
      method: "GET",
    });
  },

  // PATCH /api/managerAdmin/leads/:leadId/follow-ups/:followUpId
  updateFollowUpActivity(leadId, followUpId, payload) {
    return request(`${BASE}/leads/${leadId}/follow-ups/${followUpId}`, {
      method: "PATCH",
      body: payload,
    });
  },
};

export const {
  createTelecaller,
  getTelecallers,
  getCollegeAdmins,
  getConsultationAdmins,
  getDashboard,
  getUnassignedLeads,
  getAssignedLeads,
  assignLeads,
  getCallActivity,
  getFollowUps,
  updateFollowUpActivity,
} = managerAdminApi;

export default managerAdminApi;