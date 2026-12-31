import { request } from "./apiClient";

const BASE = "/colleges";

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

export const collegeApi = {
  // Dashboard & Colleges
  getDashboard: () => request(`${BASE}/dashboard`, { method: "GET" }),
  getMyColleges: () => request(`${BASE}/my-colleges`, { method: "GET" }),
  getPublished: (params = {}) =>
    request(`${BASE}${toQueryString(params)}`, { method: "GET" }),
  getById: (collegeId) => request(`${BASE}/${collegeId}`, { method: "GET" }),
  createCollege: (payload) =>
    request(BASE, { method: "POST", body: payload }),
  updateCollege: (collegeId, payload) =>
    request(`${BASE}/${collegeId}`, { method: "PATCH", body: payload }),

  // College images (College Admin)
  uploadImages: (collegeId, formData) =>
    request(`${BASE}/${collegeId}/images`, { method: "POST", body: formData }),
  removeGalleryImage: (collegeId, payload) =>
    request(`${BASE}/${collegeId}/images/gallery`, {
      method: "DELETE",
      body: payload,
    }),

  // College approvals (Super Admin)
  getPendingRequests: () =>
    request(`${BASE}/admin/requests`, { method: "GET" }),
  approveCollege: (collegeId) =>
    request(`${BASE}/${collegeId}/approve`, { method: "PATCH" }),
  rejectCollege: (collegeId, payload) => {
    const body =
      typeof payload === "string" ? { rejectionReason: payload } : payload;
    return request(`${BASE}/${collegeId}/reject`, {
      method: "PATCH",
      body,
    });
  },

  // College Staff management (College Admin)
  createStaff: (collegeId, payload) =>
    request(`${BASE}/${collegeId}/staff`, { method: "POST", body: payload }),
  getStaff: (collegeId) =>
    request(`${BASE}/${collegeId}/staff`, { method: "GET" }),
  updateStaff: (collegeId, staffId, payload) =>
    request(`${BASE}/${collegeId}/staff/${staffId}`, {
      method: "PATCH",
      body: payload,
    }),
  deleteStaff: (collegeId, staffId) =>
    request(`${BASE}/${collegeId}/staff/${staffId}`, { method: "DELETE" }),

  // College Staff activation (OTP)
  activateStaff: (payload) =>
    request(`${BASE}/staff/activate`, { method: "POST", body: payload }),
};

export default collegeApi;