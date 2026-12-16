// src/services/collegeService.js
import { request } from "./apiClient";

/**
 * Fetch colleges for home page feed
 * Aligned with GET /api/colleges/home-feed endpoint
 */
export async function getHomeFeedColleges(filters = {}) {
  const params = new URLSearchParams();

  if (filters.searchQuery?.trim()) {
    params.append("q", filters.searchQuery.trim());
  }

  if (filters.selectedDistrict && filters.selectedDistrict !== "All") {
    params.append("district", filters.selectedDistrict);
  }

  if (filters.selectedStream) {
    params.append("collegeType", filters.selectedStream);
    params.append("stream", filters.selectedStream);
  }

  const queryString = params.toString() ? `?${params.toString()}` : "";
  return request(`/colleges/home-feed${queryString}`);
}

/**
 * Toggle college bookmark status
 * Aligned with POST /api/wishlist/toggle endpoint
 */
export async function toggleWishlist(collegeId) {
  return request("/wishlist/toggle", {
    method: "POST",
    body: { collegeId },
  });
}