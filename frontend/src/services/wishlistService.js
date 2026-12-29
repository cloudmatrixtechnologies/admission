// src/services/wishlistService.js
import { request } from "./apiClient";

/**
 * Get student's saved wishlist colleges from MongoDB
 * GET /api/students/:studentId/wishlist
 */
export async function getStudentWishlist(studentId) {
  if (!studentId) throw new Error("Student ID is required");
  return request(`/students/${studentId}/wishlist`);
}

/**
 * Add a college to student's wishlist in MongoDB
 * POST /api/students/:studentId/wishlist
 */
export async function addCollegeToWishlist(studentId, collegeId) {
  if (!studentId || !collegeId) {
    throw new Error("Student ID and College ID are required");
  }
  return request(`/students/${studentId}/wishlist`, {
    method: "POST",
    body: { collegeId },
  });
}

/**
 * Remove a college from student's wishlist in MongoDB
 * DELETE /api/students/:studentId/wishlist/:collegeId
 */
export async function removeCollegeFromWishlist(studentId, collegeId) {
  if (!studentId || !collegeId) {
    throw new Error("Student ID and College ID are required");
  }
  return request(`/students/${studentId}/wishlist/${collegeId}`, {
    method: "DELETE",
  });
}