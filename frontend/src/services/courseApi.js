import { request } from "./apiClient";

const BASE = "/courses";

export const courseApi = {
  getActiveCourses: (category = "") => {
    const qs = category ? `?category=${encodeURIComponent(category)}` : "";
    return request(`${BASE}${qs}`, { method: "GET" });
  },
  getAllCourses: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request(`${BASE}/admin/all${qs ? `?${qs}` : ""}`, { method: "GET" });
  },
  createCourse: (payload) =>
    request(BASE, { method: "POST", body: payload }),
  updateCourse: (courseId, payload) =>
    request(`${BASE}/${courseId}`, { method: "PATCH", body: payload }),
  deleteCourse: (courseId) =>
    request(`${BASE}/${courseId}`, { method: "DELETE" }),
};

export default courseApi;