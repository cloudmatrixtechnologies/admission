const BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:8000/api";

let refreshPromise = null;
let onSessionExpiredCallback = null;

export function setSessionExpiredHandler(handler) {
  onSessionExpiredCallback = handler;
}

function isAuthBypassEndpoint(endpoint) {
  return (
    endpoint.startsWith("/auth/login") ||
    endpoint.startsWith("/auth/refresh") ||
    endpoint.startsWith("/auth/logout") ||
    endpoint.startsWith("/auth/otp/") ||
    endpoint.startsWith("/auth/register") ||
    endpoint.startsWith("/auth/password/reset")
  );
}

async function rawFetch(normalizedEndpoint, options = {}) {
  const method = (options.method || "GET").toUpperCase();
  const isStateChanging = ["POST", "PUT", "PATCH", "DELETE"].includes(method);
  const url = `${BASE_URL.replace(/\/+$/, "")}${normalizedEndpoint}`;

  const isFormData =
    typeof FormData !== "undefined" && options.body instanceof FormData;

  const body =
    options.body && !isFormData && typeof options.body !== "string"
      ? JSON.stringify(options.body)
      : options.body;

  const response = await fetch(url, {
    ...options,
    method,
    credentials: "include",
    headers: {
      ...(body && !isFormData ? { "Content-Type": "application/json" } : {}),
      ...(isStateChanging ? { "X-CSRF-Protection": "1" } : {}),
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

export async function request(endpoint, options = {}, _isRetry = false) {
  const normalizedEndpoint = endpoint.startsWith("/") ? endpoint : `/${endpoint}`;

  try {
    return await rawFetch(normalizedEndpoint, options);
  } catch (error) {
    const canRefresh =
      error?.status === 401 &&
      !_isRetry &&
      !isAuthBypassEndpoint(normalizedEndpoint);

    if (!canRefresh) {
      throw error;
    }

    try {
      if (!refreshPromise) {
        refreshPromise = rawFetch("/auth/refresh", { method: "POST" }).finally(
          () => {
            refreshPromise = null;
          }
        );
      }

      await refreshPromise;
      return await rawFetch(normalizedEndpoint, options);
    } catch (refreshError) {
      if (typeof onSessionExpiredCallback === "function") {
        onSessionExpiredCallback(refreshError);
      }
      throw refreshError;
    }
  }
}