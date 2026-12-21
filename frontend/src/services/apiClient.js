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
  const storage = persist ? localStorage : sessionStorage;
  try {
    storage.setItem("auth_token", token);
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
  const base = RAW_BASE_URL.replace(/\/+$/, "");
  let cleanEndpoint = endpoint.startsWith("/") ? endpoint : `/${endpoint}`;

  if (/\/api$/i.test(base) && /^\/api(\/|$)/i.test(cleanEndpoint)) {
    cleanEndpoint = cleanEndpoint.replace(/^\/api/i, "") || "/";
  }

  return `${base}${cleanEndpoint}`;
}

export async function request(endpoint, options = {}) {
  const method = (options.method || "GET").toUpperCase();
  const isStateChanging = ["POST", "PUT", "PATCH", "DELETE"].includes(method);
  const url = buildApiUrl(endpoint);

  const isFormData =
    typeof FormData !== "undefined" && options.body instanceof FormData;

  const body =
    options.body && !isFormData && typeof options.body !== "string"
      ? JSON.stringify(options.body)
      : options.body;

  const storedToken = getStoredAuthToken();

  const response = await fetch(url, {
    ...options,
    method,
    credentials: "include",
    headers: {
      ...(body && !isFormData ? { "Content-Type": "application/json" } : {}),
      ...(isStateChanging ? { "X-CSRF-Protection": "1" } : {}),
      ...(storedToken ? { Authorization: `Bearer ${storedToken}` } : {}),
      ...(options.headers || {}),
    },
    body,
  });

  const contentType = response.headers.get("content-type") || "";
  const data = contentType.includes("application/json")
    ? await response.json().catch(() => null)
    : null;

  if (!response.ok) {
    const error = new Error(
      data?.message || `Request failed with status ${response.status}`
    );
    error.status = response.status;
    error.isUnauthorized = response.status === 401 || response.status === 403;
    error.data = data;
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
  listAdmins: async () => {
    try {
      const response = await apiClient.get("/superAdmin/admins");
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

export default apiClient;