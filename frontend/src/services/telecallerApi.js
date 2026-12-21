import { request } from "./apiClient";

export const telecallerApi = {
  getDashboard: () => request("/telecaller/dashboard"),
  getAssignedLeads: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/telecaller/assigned-leads${qs ? `?${qs}` : ""}`);
  },
  getFollowUps: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/telecaller/follow-ups${qs ? `?${qs}` : ""}`);
  },
  getColleges: () => request("/telecaller/colleges"),
};