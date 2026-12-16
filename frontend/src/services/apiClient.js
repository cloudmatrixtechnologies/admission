const BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:8000/api";

function getStoredAuthToken() {
  try {
    return (
      localStorage.getItem("auth_token") ||
      localStorage.getItem("token") ||
      sessionStorage.getItem("auth_token") ||
      sessionStorage.getItem("token") ||
      ""
    );
  } catch {
    return "";
  }
}

export async function request(endpoint, options = {}) {
  const method = (options.method || "GET").toUpperCase();
  const isStateChanging = ["POST", "PUT", "PATCH", "DELETE"].includes(method);

  const normalizedEndpoint = endpoint.startsWith("/")
    ? endpoint
    : `/${endpoint}`;
  const url = `${BASE_URL.replace(/\/+$/, "")}${normalizedEndpoint}`;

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

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    const error = new Error(
      data?.message || `Request failed with status ${response.status}`
    );
    error.status = response.status;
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
  return request("/auth/logout", {
    method: "POST",
  });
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