// src/services/reportApi.js
const API_ROOT = (
  import.meta.env.VITE_API_BASE_URL ||
  (import.meta.env.VITE_API_URL
    ? `${import.meta.env.VITE_API_URL.replace(/\/+$/, "")}/api`
    : "http://localhost:8000/api")
).replace(/\/+$/, "");

const REPORTS_BASE_URL = `${API_ROOT}/reports`;

let onUnauthorizedHandler = null;
export const setReportUnauthorizedHandler = (fn) => {
  onUnauthorizedHandler = typeof fn === "function" ? fn : null;
};

const getStoredToken = () => {
  try {
    return (
      localStorage.getItem("auth_token") ||
      localStorage.getItem("accessToken") ||
      localStorage.getItem("token") ||
      localStorage.getItem("admin_token") ||
      sessionStorage.getItem("auth_token") ||
      sessionStorage.getItem("accessToken") ||
      sessionStorage.getItem("token") ||
      ""
    );
  } catch {
    return "";
  }
};

const buildQueryString = (params = {}) => {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (
      value !== undefined &&
      value !== null &&
      value !== "" &&
      value !== "All"
    ) {
      query.append(key, String(value));
    }
  });
  const qs = query.toString();
  return qs ? `?${qs}` : "";
};

const fetchReport = async (endpoint, params = {}) => {
  const queryString = buildQueryString(params);
  const token = getStoredToken();

  const headers = {
    "Content-Type": "application/json",
    "X-CSRF-Protection": "1",
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${REPORTS_BASE_URL}${endpoint}${queryString}`, {
    method: "GET",
    headers,
    credentials: "include",
  });

  const data = await res.json().catch(() => ({}));

  if (res.status === 401) {
    if (onUnauthorizedHandler) {
      onUnauthorizedHandler(data);
    }
    const err = new Error(
      data.message || "Session expired. Please sign in again."
    );
    err.status = 401;
    err.code = "UNAUTHORIZED";
    throw err;
  }

  if (!res.ok) {
    const err = new Error(
      data.message || `Failed to fetch report (${res.status})`
    );
    err.status = res.status;
    throw err;
  }

  return {
    report: data.report !== undefined ? data.report : data,
    count:
      typeof data.count === "number"
        ? data.count
        : Array.isArray(data.report)
        ? data.report.length
        : 0,
    raw: data,
  };
};

export const reportApi = {
  getSummary: (filters) => fetchReport("/summary", filters),
  getConversion: (filters) => fetchReport("/conversion", filters),
  getTelecallerPerformance: (filters) =>
    fetchReport("/telecallerPerformance", filters),
  getCollegeLeads: (filters) => fetchReport("/collegeLeads", filters),
  getConsultationLeads: (filters) =>
    fetchReport("/consultationLeads", filters),
  getFollowUpResults: (filters) => fetchReport("/followUpResults", filters),
};

export const {
  getSummary,
  getConversion,
  getTelecallerPerformance,
  getCollegeLeads,
  getConsultationLeads,
  getFollowUpResults,
} = reportApi;

export default reportApi;