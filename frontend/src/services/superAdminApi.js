import apiClient from "./apiClient";

export const superAdminApi = {
  createAdmin: async (adminData) => {
    const response = await apiClient.post(
      "/superAdmin/admins",
      adminData
    );

    return response?.data ?? response;
  },
};

export default superAdminApi;