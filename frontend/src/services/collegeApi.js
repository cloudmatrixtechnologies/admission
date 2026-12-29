import { request } from "./apiClient";

export const collegeApi = {
  getDashboard: () => request("/colleges/dashboard"),
  getMyColleges: () => request("/colleges/my-colleges"),
  getPublished: () => request("/colleges"),
  getById: (collegeId) => request(`/colleges/${collegeId}`),
  createCollege: (payload) =>
    request("/colleges", { method: "POST", body: JSON.stringify(payload) }),
  updateCollege: (collegeId, payload) =>
    request(`/colleges/${collegeId}`, { method: "PATCH", body: JSON.stringify(payload) }),

  // College images (College Admin)
  uploadImages: (collegeId, formData) =>
    request(`/colleges/${collegeId}/images`, { method: "POST", body: formData }),
  removeGalleryImage: (collegeId, payload) =>
    request(`/colleges/${collegeId}/images/gallery`, {
      method: "DELETE",
      body: JSON.stringify(payload),
    }),

  // College approvals (Super Admin)
  getPendingRequests: () => request("/colleges/admin/requests"),
  approveCollege: (collegeId) =>
    request(`/colleges/${collegeId}/approve`, { method: "PATCH" }),
  rejectCollege: (collegeId, payload) =>
    request(`/colleges/${collegeId}/reject`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),

  // College Staff management (College Admin)
  createStaff: (collegeId, payload) =>
    request(`/colleges/${collegeId}/staff`, { method: "POST", body: JSON.stringify(payload) }),
  getStaff: (collegeId) => request(`/colleges/${collegeId}/staff`),
  updateStaff: (collegeId, staffId, payload) =>
    request(`/colleges/${collegeId}/staff/${staffId}`, { method: "PATCH", body: JSON.stringify(payload) }),
  deleteStaff: (collegeId, staffId) =>
    request(`/colleges/${collegeId}/staff/${staffId}`, { method: "DELETE" }),

  // College Staff activation (OTP)
  activateStaff: (payload) =>
    request("/colleges/staff/activate", { method: "POST", body: JSON.stringify(payload) }),
};