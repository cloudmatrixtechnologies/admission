// src/services/applicationService.js
import { request } from "./apiClient";

/**
 * Submit a college + course application to MongoDB
 * POST /api/applications
 */
export async function createApplication({ collegeId, courseId }) {
  if (!collegeId || !courseId) {
    throw new Error("College ID and Course ID are required");
  }
  return request("/applications", {
    method: "POST",
    body: {
      college: collegeId,
      course: courseId,
    },
  });
}

/**
 * Get logged-in student's applications from MongoDB
 * GET /api/applications/student/:studentId
 */
export async function getMyApplications(studentId) {
  if (!studentId) throw new Error("Student ID is required");
  return request(`/applications/student/${studentId}`);
}

/**
 * Get a single application by ID
 * GET /api/applications/:applicationId
 */
export async function getApplicationById(applicationId) {
  if (!applicationId) throw new Error("Application ID is required");
  return request(`/applications/${applicationId}`);
}