import apiClient from "./apiClient";

const TOKEN_KEYS = [
  "auth_token",
  "token",
  "accessToken",
  "admizan_token",
  "authToken",
  "admin_token",
];

function getStoredToken() {
  for (const key of TOKEN_KEYS) {
    try {
      const val =
        localStorage.getItem(key) || sessionStorage.getItem(key) || "";
      if (val) return val;
    } catch {
      // Ignore storage access errors
    }
  }
  return "";
}

function getAuthHeaders(extraHeaders = {}) {
  const token = getStoredToken();
  return {
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...extraHeaders,
  };
}

function withQuery(endpoint, params = {}) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params || {})) {
    if (value !== undefined && value !== null && value !== "") {
      search.set(key, String(value));
    }
  }
  const qs = search.toString();
  return qs ? `${endpoint}?${qs}` : endpoint;
}

export const superAdminApi = {
  listAdmins: async (params = {}) => {
    try {
      const headers = getAuthHeaders();
      const response = await apiClient.get(
        withQuery("/superAdmin/admins", params),
        { headers }
      );
      const payload = response?.data ?? response;
      if (Array.isArray(payload)) return payload;
      return payload?.admins ?? payload?.data ?? [];
    } catch (err) {
      if (err?.status === 404 || err?.status === 401) return [];
      throw err;
    }
  },

  getAdmins: async (params = {}) => superAdminApi.listAdmins(params),

  createAdmin: async (adminData) => {
    const headers = getAuthHeaders();
    const response = await apiClient.post("/superAdmin/admins", adminData, {
      headers,
    });
    return response?.data ?? response;
  },

  updateAdmin: async (adminId, adminData) => {
    if (!adminId) throw new Error("Admin ID is required.");
    const headers = getAuthHeaders();
    const response = await apiClient.patch(
      `/superAdmin/admins/${adminId}`,
      adminData,
      { headers }
    );
    return response?.data ?? response;
  },
};

export default superAdminApi;