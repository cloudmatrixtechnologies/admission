const RAW_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:8000/api";

const TOKEN_STORAGE_KEYS = [
  "auth_token",
  "token",
  "accessToken",
  "admin_token",
];

const ROLE_LOGIN_ENDPOINTS = {
  student: "/auth/login",
  superAdmin: "/auth/superAdmin/login",
  managerAdmin: "/auth/managerAdmin/login",
  telecaller: "/auth/telecaller/login",
  collegeAdmin: "/auth/collegeAdmin/login",
  collegeStaff: "/auth/collegeStaff/login",
  consultationAdmin: "/auth/consultationAdmin/login",
  consultationStaff: "/auth/consultationStaff/login",
};

function getStoredAuthToken() {
  for (const key of TOKEN_STORAGE_KEYS) {
    try {
      const val =
        localStorage.getItem(key) || sessionStorage.getItem(key) || "";
      if (val) return val;
    } catch {
      // Ignore storage access errors
    }
  }
  return "";
}

export function setStoredAuthToken(token, { persist = true } = {}) {
  if (!token) return;
  const primary = persist ? localStorage : sessionStorage;
  const secondary = persist ? sessionStorage : localStorage;

  try {
    primary.setItem("auth_token", token);
    for (const key of TOKEN_STORAGE_KEYS) {
      if (key !== "auth_token") {
        localStorage.removeItem(key);
        sessionStorage.removeItem(key);
      }
      secondary.removeItem(key);
    }
  } catch {
    // Ignore storage access errors
  }
}

export function clearStoredAuthToken() {
  for (const key of TOKEN_STORAGE_KEYS) {
    try {
      localStorage.removeItem(key);
      sessionStorage.removeItem(key);
    } catch {
      // Ignore storage access errors
    }
  }
}

function buildApiUrl(endpoint) {
  if (typeof endpoint !== "string" || !endpoint.trim()) {
    throw new Error("API endpoint must be a non-empty string.");
  }

  if (/^https?:\/\//i.test(endpoint)) {
    return endpoint;
  }

  const base = RAW_BASE_URL.replace(/\/+$/, "");
  let cleanEndpoint = endpoint.startsWith("/") ? endpoint : `/${endpoint}`;

  if (/\/api$/i.test(base) && /^\/api(\/|\?|$)/i.test(cleanEndpoint)) {
    cleanEndpoint = cleanEndpoint.replace(/^\/api/i, "") || "/";
  }

  return `${base}${cleanEndpoint}`;
}

function buildQueryString(params = {}) {
  const searchParams = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== "") {
      searchParams.set(key, String(value));
    }
  }
  const qs = searchParams.toString();
  return qs ? `?${qs}` : "";
}

function normalizeHeaders(inputHeaders) {
  if (!inputHeaders) return {};
  if (inputHeaders instanceof Headers) {
    return Object.fromEntries(inputHeaders.entries());
  }
  return { ...inputHeaders };
}

export async function request(endpoint, options = {}) {
  const { headers: rawHeaders, body: rawBody, method: rawMethod, ...rest } =
    options;

  const method = (rawMethod || "GET").toUpperCase();
  const isStateChanging = ["POST", "PUT", "PATCH", "DELETE"].includes(method);
  const url = buildApiUrl(endpoint);

  const isFormData =
    typeof FormData !== "undefined" && rawBody instanceof FormData;
  const isBlobOrBuffer =
    (typeof Blob !== "undefined" && rawBody instanceof Blob) ||
    (typeof ArrayBuffer !== "undefined" && ArrayBuffer.isView(rawBody));

  const hasBody = rawBody !== undefined && rawBody !== null;
  const body =
    hasBody && !isFormData && !isBlobOrBuffer && typeof rawBody !== "string"
      ? JSON.stringify(rawBody)
      : rawBody;

  const storedToken = getStoredAuthToken();
  const customHeaders = normalizeHeaders(rawHeaders);

  const headers = {
    ...(hasBody && !isFormData && !isBlobOrBuffer
      ? { "Content-Type": "application/json" }
      : {}),
    ...(isStateChanging ? { "X-CSRF-Protection": "1" } : {}),
    ...(storedToken ? { Authorization: `Bearer ${storedToken}` } : {}),
    ...customHeaders,
  };

  const response = await fetch(url, {
    ...rest,
    method,
    credentials: rest.credentials ?? "include",
    headers,
    ...(hasBody ? { body } : {}),
  });

  const contentType = response.headers.get("content-type") || "";
  const isJson =
    contentType.includes("application/json") || contentType.includes("+json");
  const data = isJson ? await response.json().catch(() => null) : null;

  if (!response.ok) {
    const error = new Error(
      data?.message || `Request failed with status ${response.status}`
    );
    error.status = response.status;
    error.isUnauthorized = response.status === 401 || response.status === 403;
    error.data = data;
    error.errors = Array.isArray(data?.errors) ? data.errors : [];
    throw error;
  }

  return data;
}

export async function loginAdmin({
  mobileNumber,
  mobileCountry = "IN",
  password,
  role,
  isSuperAdmin = false,
}) {
  const endpoint =
    (role && ROLE_LOGIN_ENDPOINTS[role]) ||
    (isSuperAdmin ? "/auth/superAdmin/login" : "/auth/login");

  const data = await request(endpoint, {
    method: "POST",
    body: {
      mobileNumber,
      mobileCountry,
      password,
    },
  });

  const token =
    data?.token ||
    data?.accessToken ||
    data?.data?.token ||
    data?.data?.accessToken ||
    "";
  if (token) {
    setStoredAuthToken(token);
  }

  try {
    localStorage.setItem("admizan_session_active", "1");
  } catch {
    // Ignore storage access errors
  }

  return data;
}

export async function logoutAdmin() {
  try {
    return await request("/auth/logout", {
      method: "POST",
    });
  } catch (err) {
    if (err?.status === 401) {
      return { success: true };
    }
    throw err;
  } finally {
    clearStoredAuthToken();
    try {
      localStorage.removeItem("admizan_session_active");
    } catch {
      // Ignore storage access errors
    }
  }
}

export const apiClient = {
  get: (endpoint, options = {}) =>
    request(endpoint, { ...options, method: "GET" }),
  post: (endpoint, body, options = {}) =>
    request(endpoint, { ...options, method: "POST", body }),
  put: (endpoint, body, options = {}) =>
    request(endpoint, { ...options, method: "PUT", body }),
  patch: (endpoint, body, options = {}) =>
    request(endpoint, { ...options, method: "PATCH", body }),
  delete: (endpoint, options = {}) =>
    request(endpoint, { ...options, method: "DELETE" }),
};

export const superAdminApi = {
  listAdmins: async (params = {}) => {
    try {
      const response = await apiClient.get(
        `/superAdmin/admins${buildQueryString(params)}`
      );
      const payload = response?.data ?? response;
      if (Array.isArray(payload)) return payload;
      return payload?.admins ?? payload?.data ?? [];
    } catch (err) {
      if (err?.status === 404 || err?.status === 401) return [];
      throw err;
    }
  },

  createAdmin: async (adminData) => {
    const response = await apiClient.post("/superAdmin/admins", adminData);
    return response?.data ?? response;
  },

  updateAdmin: async (adminId, adminData) => {
    const response = await apiClient.patch(
      `/superAdmin/admins/${adminId}`,
      adminData
    );
    return response?.data ?? response;
  },
};

export const familyApi = {
  getFamilyDetails: async (studentId) => {
    if (!studentId) throw new Error("Student ID is required.");
    const response = await apiClient.get(`/students/${studentId}/family`);
    return response?.family ?? null;
  },

  updateFamilyDetails: async (studentId, payload) => {
    if (!studentId) throw new Error("Student ID is required.");
    const response = await apiClient.put(
      `/students/${studentId}/family`,
      payload
    );
    return response?.family ?? null;
  },
};

export function getStudentIdFromLead(lead) {
  if (!lead || typeof lead !== "object") return "";
  if (typeof lead.student === "string") return lead.student;
  if (lead.student?._id) return String(lead.student._id);
  if (lead.student?.id) return String(lead.student.id);
  if (lead.studentId) return String(lead.studentId);
  return "";
}

export async function getLeadFamilyDetails(leadOrStudentId) {
  const studentId =
    typeof leadOrStudentId === "string"
      ? leadOrStudentId
      : getStudentIdFromLead(leadOrStudentId);

  if (!studentId) {
    return { studentId: null, family: null, reason: "MISSING_STUDENT_ID" };
  }

  try {
    const family = await familyApi.getFamilyDetails(studentId);
    return { studentId, family, reason: null };
  } catch (err) {
    if (err?.status === 404) {
      return { studentId, family: null, reason: "NOT_FOUND" };
    }
    if (err?.status === 403) {
      return { studentId, family: null, reason: "FORBIDDEN" };
    }
    throw err;
  }
}

export function normalizeLead(raw) {
  if (!raw || typeof raw !== "object") return null;

  const studentObj =
    raw.student && typeof raw.student === "object" ? raw.student : null;
  const studentId = getStudentIdFromLead(raw);

  return {
    ...raw,
    id: raw._id || raw.id,
    studentId,
    studentName: studentObj?.fullName || raw.studentName || "—",
    studentCode: studentObj?.studentId || raw.studentCode || "",
    parentUser: studentObj?.parentUser || null,
    interestedColleges: Array.isArray(raw.interestedColleges)
      ? raw.interestedColleges
      : [],
    interestedCourses: Array.isArray(raw.interestedCourses)
      ? raw.interestedCourses
      : [],
    callLogs: Array.isArray(raw.callLogs) ? raw.callLogs : [],
    followUps: Array.isArray(raw.followUps) ? raw.followUps : [],
    history: Array.isArray(raw.history) ? raw.history : [],
  };
}

export const leadApi = {
  createLead: async (payload) => {
    const response = await apiClient.post("/leads", payload);
    return response?.lead ?? response?.data ?? response;
  },

  getLeads: async (params = {}) => {
    const response = await apiClient.get(`/leads${buildQueryString(params)}`);
    return response?.leads ?? response?.data?.leads ?? response?.data ?? [];
  },

  getCallHistory: async (params = {}) => {
    const response = await apiClient.get(
      `/leads/call-history${buildQueryString(params)}`
    );
    return response?.history ?? response?.logs ?? response?.data ?? response;
  },

  getLeadById: async (leadId) => {
    if (!leadId) throw new Error("Lead ID is required.");
    const response = await apiClient.get(`/leads/${leadId}`);
    return response?.lead ?? response?.data ?? response;
  },

  getFamilyDetails: (leadOrStudentId) => getLeadFamilyDetails(leadOrStudentId),

  assignTelecaller: async (leadId, payload) => {
    if (!leadId) throw new Error("Lead ID is required.");
    const response = await apiClient.patch(
      `/leads/${leadId}/assign-telecaller`,
      payload
    );
    return response?.lead ?? response?.data ?? response;
  },

  shareLead: async (leadId, payload) => {
    if (!leadId) throw new Error("Lead ID is required.");
    const response = await apiClient.patch(`/leads/${leadId}/share`, payload);
    return response?.lead ?? response?.data ?? response;
  },

  updateCallStatus: async (leadId, payload) => {
    if (!leadId) throw new Error("Lead ID is required.");
    const response = await apiClient.patch(
      `/leads/${leadId}/call-status`,
      payload
    );
    return response?.lead ?? response?.data ?? response;
  },

  addCallLog: async (leadId, payload) => {
    if (!leadId) throw new Error("Lead ID is required.");
    const response = await apiClient.post(
      `/leads/${leadId}/call-logs`,
      payload
    );
    return response?.callLog ?? response?.lead ?? response?.data ?? response;
  },

  addFollowUp: async (leadId, payload) => {
    if (!leadId) throw new Error("Lead ID is required.");
    const response = await apiClient.post(
      `/leads/${leadId}/follow-ups`,
      payload
    );
    return response?.followUp ?? response?.lead ?? response?.data ?? response;
  },

  updateFollowUpStatus: async (leadId, followUpId, payload) => {
    if (!leadId) throw new Error("Lead ID is required.");
    if (!followUpId) throw new Error("Follow-up ID is required.");
    const response = await apiClient.patch(
      `/leads/${leadId}/follow-ups/${followUpId}/status`,
      payload
    );
    return response?.followUp ?? response?.lead ?? response?.data ?? response;
  },

  reviewLead: async (leadId, payload) => {
    if (!leadId) throw new Error("Lead ID is required.");
    const response = await apiClient.patch(`/leads/${leadId}/review`, payload);
    return response?.lead ?? response?.data ?? response;
  },
};

export default apiClient;