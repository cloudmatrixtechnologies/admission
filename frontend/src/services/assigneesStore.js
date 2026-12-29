import { managerAdminApi } from "./managerAdminApi";
import { request } from "./apiClient";

export function normalizeAssignee(raw, fallbackRole = "telecaller") {
  const id = String(
    raw?.id || raw?._id || raw?.username || raw?.mobileNumber || raw?.name || ""
  ).trim();
  const name = String(raw?.fullName || raw?.name || "").trim();
  if (!name) return null;

  return {
    id: id || `${fallbackRole}:${name}`,
    name,
    role: String(raw?.role || fallbackRole),
    mobile: raw?.mobileNumber || raw?.mobile || "",
    username: raw?.username || raw?.email || "",
  };
}

export async function fetchAllAssigneesFromApi() {
  const results = [];

  // 1. Telecallers from backend
  try {
    const tcRes = await managerAdminApi.getTelecallers();
    const tcList = Array.isArray(tcRes)
      ? tcRes
      : tcRes?.telecallers || tcRes?.data || [];
    tcList.forEach((tc) => {
      const item = normalizeAssignee(tc, "telecaller");
      if (item) results.push(item);
    });
  } catch {
    // Ignore if endpoint is unavailable
  }

  // 2. Admins from backend (if your backend exposes an admins endpoint)
  try {
    const adminRes = await request("/managerAdmin/admins", { method: "GET" });
    const adminList = Array.isArray(adminRes)
      ? adminRes
      : adminRes?.admins || adminRes?.data || [];
    adminList.forEach((adm) => {
      const item = normalizeAssignee(adm, adm?.role || "collegeAdmin");
      if (item) results.push(item);
    });
  } catch {
    // Ignore if no separate admins endpoint exists
  }

  // Deduplicate by role + id
  const map = new Map();
  results.forEach((item) => {
    map.set(`${item.role}:${item.id}`, item);
  });
  return Array.from(map.values());
}