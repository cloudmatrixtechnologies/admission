// src/services/collegeService.js
import { request } from "./apiClient";

/**
 * Fetch published colleges from GET /api/colleges
 */
export async function getPublishedColleges(filters = {}) {
  const params = new URLSearchParams();

  if (filters.searchQuery?.trim()) {
    params.append("search", filters.searchQuery.trim());
  }

  if (filters.selectedDistrict && filters.selectedDistrict !== "All") {
    params.append("district", filters.selectedDistrict);
  }

  if (filters.selectedStream) {
    params.append("collegeType", filters.selectedStream);
  }

  const queryString = params.toString() ? `?${params.toString()}` : "";
  return request(`/colleges${queryString}`);
}

/**
 * Kept as an alias so existing imports keep working
 */
export const getHomeFeedColleges = getPublishedColleges;

/**
 * Fetch a single published college from GET /api/colleges/:collegeId
 */
export async function getCollegeById(collegeId) {
  if (!collegeId) throw new Error("College ID is required");
  return request(`/colleges/${collegeId}`);
}

/**
 * Toggle college bookmark status
 */
export async function toggleWishlist(collegeId) {
  return request("/wishlist/toggle", {
    method: "POST",
    body: { collegeId },
  });
}