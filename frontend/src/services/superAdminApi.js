import apiClient from "./apiClient";

function getStoredToken() {
  try {
    return (
      localStorage.getItem("token") ||
      localStorage.getItem("accessToken") ||
      localStorage.getItem("admizan_token") ||
      localStorage.getItem("authToken") ||
      ""
    );
  } catch {
    return "";
  }
}

function getAuthHeaders(extraHeaders = {}) {
  const token = getStoredToken();
  return {
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...extraHeaders,
  };
}

export const superAdminApi = {
  listAdmins: async (params = {}) => {
    const headers = getAuthHeaders();
    const response = await apiClient.get("/superAdmin/admins", {
      params,
      headers,
    });
    const payload = response?.data ?? response;
    if (Array.isArray(payload)) return payload;
    return payload?.admins ?? payload?.data ?? [];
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