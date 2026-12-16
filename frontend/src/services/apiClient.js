const RAW_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:8000/api";

const TOKEN_STORAGE_KEYS = [
  "auth_token",
  "token",
  "accessToken",
  "admin_token",
];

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
  isSuperAdmin = false,
}) {
  const endpoint = isSuperAdmin ? "/auth/superAdmin/login" : "/auth/login";

  return request(endpoint, {
    method: "POST",
    body: {
      mobileNumber,
      mobileCountry,
      password,
    },
  });
}

export async function logoutAdmin() {
  try {
    return await request("/auth/logout", {
      method: "POST",
    });
  } finally {
    clearStoredAuthToken();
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

export default apiClient;