// src/services/courseService.js
import { request } from "./apiClient";

/**
 * Get all active courses from MongoDB
 * GET /api/courses
 */
export async function getCourses(params = {}) {
  const query = new URLSearchParams(params).toString();
  return request(query ? `/courses?${query}` : "/courses");
}