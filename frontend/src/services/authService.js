// src/services/authService.js
const API_BASE_URL = (
  import.meta.env.VITE_API_URL ||
  import.meta.env.VITE_API_BASE_URL ||
  "http://localhost:8000/api"
).replace(/\/+$/, "");

const USE_MOCK_AUTH = import.meta.env.VITE_MOCK_AUTH === "true";

const SESSION_ACTIVE_KEY = "admizan_session_active";
const TOKEN_STORAGE_KEYS = [
  "auth_token",
  "token",
  "accessToken",
  "admin_token",
];

const LOGIN_PATHS = {
  student: "/auth/login",
  superAdmin: "/auth/superAdmin/login",
  managerAdmin: "/auth/managerAdmin/login",
  telecaller: "/auth/telecaller/login",
  collegeAdmin: "/auth/collegeAdmin/login",
  collegeStaff: "/auth/collegeStaff/login",
  consultationAdmin: "/auth/consultationAdmin/login",
  consultationStaff: "/auth/consultationStaff/login",
};

const ALL_LOGIN_PATHS = Object.values(LOGIN_PATHS);

let refreshPromise = null;
let onSessionExpiredCallback = null;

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

function clearStoredAuthToken() {
  for (const key of TOKEN_STORAGE_KEYS) {
    try {
      localStorage.removeItem(key);
      sessionStorage.removeItem(key);
    } catch {
      // Ignore storage access errors
    }
  }
}

export function markSessionActive(active) {
  try {
    if (active) {
      localStorage.setItem(SESSION_ACTIVE_KEY, "1");
    } else {
      localStorage.removeItem(SESSION_ACTIVE_KEY);
    }
  } catch {
    // Ignore storage access errors
  }
}

export function hasSessionMarker() {
  try {
    return localStorage.getItem(SESSION_ACTIVE_KEY) === "1";
  } catch {
    return false;
  }
}

export function setSessionExpiredHandler(handler) {
  onSessionExpiredCallback = handler;
}

function notifySessionExpired(error) {
  if (typeof onSessionExpiredCallback === "function") {
    onSessionExpiredCallback(error);
  }
}

async function parseResponse(response) {
  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const error = new Error(
      data?.message ||
        (response.status === 429
          ? "Too many requests. Please try again later."
          : "Request failed. Please check your details and try again.")
    );
    error.status = response.status;
    error.errors = data?.errors || null;
    throw error;
  }

  return data;
}

async function requestWithAuth(endpoint, options = {}, _isRetry = false) {
  const method = (options.method || "GET").toUpperCase();
  const cleanEndpoint = endpoint.startsWith("/") ? endpoint : `/${endpoint}`;
  const url = `${API_BASE_URL}${cleanEndpoint}`;
  const isStateChanging = !["GET", "HEAD", "OPTIONS"].includes(method);
  const storedToken = getStoredAuthToken();

  const rawBody = options.body;
  const isFormData =
    typeof FormData !== "undefined" && rawBody instanceof FormData;
  const body =
    rawBody !== undefined &&
    rawBody !== null &&
    !isFormData &&
    typeof rawBody !== "string"
      ? JSON.stringify(rawBody)
      : rawBody;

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
    ...(body !== undefined ? { body } : {}),
  });

  const isLoginRoute = ALL_LOGIN_PATHS.some((path) =>
    cleanEndpoint.startsWith(path)
  );

  const isAuthBypassRoute =
    isLoginRoute ||
    cleanEndpoint.startsWith("/auth/refresh") ||
    cleanEndpoint.startsWith("/auth/logout") ||
    cleanEndpoint.startsWith("/auth/otp/") ||
    cleanEndpoint.startsWith("/auth/register") ||
    cleanEndpoint.startsWith("/auth/reset-password");

  const canRefresh =
    response.status === 401 && !_isRetry && !isAuthBypassRoute;

  if (canRefresh) {
    try {
      if (!refreshPromise) {
        refreshPromise = fetch(`${API_BASE_URL}/auth/refresh`, {
          method: "POST",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
            "X-CSRF-Protection": "1",
            ...(storedToken ? { Authorization: `Bearer ${storedToken}` } : {}),
          },
        })
          .then(parseResponse)
          .finally(() => {
            refreshPromise = null;
          });
      }

      await refreshPromise;
      return requestWithAuth(cleanEndpoint, options, true);
    } catch (refreshError) {
      markSessionActive(false);
      clearStoredAuthToken();
      notifySessionExpired(refreshError);
      throw refreshError;
    }
  }

  return parseResponse(response);
}

async function postJson(endpoint, payload) {
  return requestWithAuth(endpoint, {
    method: "POST",
    body: payload,
  });
}

async function getJson(endpoint) {
  return requestWithAuth(endpoint, {
    method: "GET",
  });
}

export async function requestRegistrationOtp(
  mobileNumber,
  mobileCountry = "IN"
) {
  if (USE_MOCK_AUTH) {
    await new Promise((r) => setTimeout(r, 400));
    return {
      success: true,
      message: "Offline test mode: enter any 6 digits (e.g., 123456).",
    };
  }

  return postJson("/auth/otp/request", {
    mobileNumber: String(mobileNumber || "").trim(),
    mobileCountry: mobileCountry || "IN",
    purpose: "registration",
  });
}

export async function verifyRegistrationOtp(
  mobileNumber,
  otp,
  mobileCountry = "IN"
) {
  if (USE_MOCK_AUTH) {
    await new Promise((r) => setTimeout(r, 400));
    return {
      success: true,
      verificationToken: `mock_token_${mobileNumber}_${Date.now()}`,
    };
  }

  const result = await postJson("/auth/otp/verify", {
    mobileNumber: String(mobileNumber || "").trim(),
    mobileCountry: mobileCountry || "IN",
    otp: String(otp || "").trim(),
    purpose: "registration",
  });

  const verificationToken =
    result?.verificationToken ||
    result?.mobileVerificationToken ||
    result?.guardianVerificationToken ||
    result?.token ||
    result?.data?.verificationToken ||
    result?.data?.token ||
    "";

  if (!verificationToken) {
    throw new Error(
      "OTP verified, but verification token was missing in server response."
    );
  }

  return {
    ...result,
    verificationToken,
  };
}

export async function resetStudentPassword({
  mobileNumber,
  mobileCountry = "IN",
  otp,
  newPassword,
  confirmPassword,
}) {
  if (USE_MOCK_AUTH) {
    await new Promise((r) => setTimeout(r, 400));
    return {
      success: true,
      message: "OTP verified and new password saved.",
    };
  }

  return postJson("/auth/reset-password", {
    mobileNumber: String(mobileNumber || "").trim(),
    mobileCountry: mobileCountry || "IN",
    otp: String(otp || "").trim(),
    newPassword,
    confirmPassword,
  });
}

export async function registerStudentAccount(formData) {
  const studentCountry = formData.mobileCountry || "IN";
  const parentCountry = formData.guardianCountry || "IN";
  const isSameNumber =
    studentCountry === parentCountry &&
    formData.mobileNumber.trim() === formData.guardianMobile.trim();

  if (USE_MOCK_AUTH) {
    await new Promise((r) => setTimeout(r, 500));
    return {
      success: true,
      message: "Registration completed successfully.",
      accountType: isSameNumber ? "parentOnly" : "parentAndStudent",
      studentAccountCreated: !isSameNumber,
      studentProfileCreated: true,
    };
  }

  const payload = {
    mobileNumber: formData.mobileNumber.trim(),
    mobileCountry: studentCountry,
    guardianMobile: formData.guardianMobile.trim(),
    guardianCountry: parentCountry,
    parentRelationship: (formData.parentRelationship || "father").toLowerCase(),
    fullName: formData.fullName.trim(),
    email: formData.email.trim(),
    dateOfBirth: formData.dateOfBirth || formData.dob,
    gender: formData.gender.toLowerCase(),
    password: formData.password,
    confirmPassword: formData.confirmPassword,
    mobileVerificationToken: formData.mobileVerificationToken,
    ...(!isSameNumber && formData.guardianVerificationToken
      ? { guardianVerificationToken: formData.guardianVerificationToken }
      : {}),
    ...(formData.religion ? { religion: formData.religion } : {}),
    ...(formData.caste ? { caste: formData.caste.trim() } : {}),
    ...(formData.community ? { community: formData.community } : {}),
    ...(formData.motherTongue ? { motherTongue: formData.motherTongue } : {}),
    ...(formData.bloodGroup ? { bloodGroup: formData.bloodGroup } : {}),
    ...(formData.currentAddress?.addressLine1
      ? {
          currentAddress: formData.currentAddress,
          isSameAsPermanent: Boolean(formData.isSameAsPermanent),
          permanentAddress: formData.isSameAsPermanent
            ? formData.currentAddress
            : formData.permanentAddress,
        }
      : {}),
  };

  return postJson("/auth/register", payload);
}

export async function loginStudent({
  mobileNumber,
  mobileCountry = "IN",
  password,
}) {
  if (USE_MOCK_AUTH) {
    await new Promise((r) => setTimeout(r, 400));
    markSessionActive(true);
    return {
      success: true,
      data: {
        fullName: "Student User",
        studentIdDisplay: "STU00124",
        role: "STUDENT",
      },
    };
  }

  const result = await postJson("/auth/login", {
    mobileNumber: String(mobileNumber || "").trim(),
    mobileCountry: mobileCountry || "IN",
    password,
  });

  if (result?.success !== false) {
    markSessionActive(true);
  }

  return result;
}

export async function fetchCurrentUser() {
  if (USE_MOCK_AUTH) {
    return { success: false, user: null };
  }
  return getJson("/auth/me");
}

export async function sendSessionActivity() {
  if (USE_MOCK_AUTH) {
    return { success: true };
  }
  return postJson("/auth/activity", {});
}

export async function logoutSession() {
  try {
    if (USE_MOCK_AUTH) {
      return { success: true };
    }
    return await postJson("/auth/logout", {});
  } catch (err) {
    if (err?.status === 401) {
      return { success: true };
    }
    throw err;
  } finally {
    markSessionActive(false);
    clearStoredAuthToken();
  }
}

export async function changeAccountPassword(payload) {
  if (USE_MOCK_AUTH) {
    return { success: true };
  }
  return postJson("/auth/change-password", payload);
}

export async function requestMobileChange(payload) {
  return postJson("/auth/mobile-change/request", payload);
}

export async function verifyMobileChange(payload) {
  return postJson("/auth/mobile-change/verify", payload);
}

export async function confirmMobileChange(payload) {
  return postJson("/auth/mobile-change/confirm", payload);
}

export const authApi = {
  async login(role, { mobileNumber, mobileCountry = "IN", password }) {
    const endpoint = LOGIN_PATHS[role] || "/auth/login";
    const result = await postJson(endpoint, {
      mobileNumber: String(mobileNumber || "").trim(),
      mobileCountry: mobileCountry || "IN",
      password,
    });

    if (result?.success !== false) {
      markSessionActive(true);
    }

    return result;
  },
  requestOtp: (payload) => postJson("/auth/otp/request", payload),
  verifyOtp: (payload) => postJson("/auth/otp/verify", payload),
  getMe: () => getJson("/auth/me"),
  refresh: () => postJson("/auth/refresh", {}),
  pingActivity: () => postJson("/auth/activity", {}),
  changePassword: (payload) => postJson("/auth/change-password", payload),
  resetPassword: (payload) => postJson("/auth/reset-password", payload),
  requestMobileChange: (payload) =>
    postJson("/auth/mobile-change/request", payload),
  verifyMobileChange: (payload) =>
    postJson("/auth/mobile-change/verify", payload),
  confirmMobileChange: (payload) =>
    postJson("/auth/mobile-change/confirm", payload),
  logout: () => logoutSession(),
};