// src/services/authService.js
const API_BASE_URL =
  import.meta.env.VITE_API_URL || "http://localhost:8000/api";
const USE_MOCK_AUTH = import.meta.env.VITE_MOCK_AUTH === "true";

const SESSION_ACTIVE_KEY = "admizan_session_active";

let refreshPromise = null;
let onSessionExpiredCallback = null;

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
  const url = `${API_BASE_URL}${endpoint}`;
  const isStateChanging = !["GET", "HEAD", "OPTIONS"].includes(method);

  const response = await fetch(url, {
    ...options,
    method,
    credentials: "include",
    headers: {
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...(isStateChanging ? { "X-CSRF-Protection": "1" } : {}),
      ...(options.headers || {}),
    },
  });

  const isAuthBypassRoute =
    endpoint.startsWith("/auth/login") ||
    endpoint.startsWith("/auth/refresh") ||
    endpoint.startsWith("/auth/logout") ||
    endpoint.startsWith("/auth/otp/") ||
    endpoint.startsWith("/auth/register") ||
    endpoint.startsWith("/auth/reset-password");

  const canRefresh =
    response.status === 401 &&
    !_isRetry &&
    !isAuthBypassRoute &&
    (!endpoint.startsWith("/auth/me") || hasSessionMarker());

  if (canRefresh) {
    try {
      if (!refreshPromise) {
        refreshPromise = fetch(`${API_BASE_URL}/auth/refresh`, {
          method: "POST",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
            "X-CSRF-Protection": "1",
          },
        })
          .then(parseResponse)
          .finally(() => {
            refreshPromise = null;
          });
      }

      await refreshPromise;
      return requestWithAuth(endpoint, options, true);
    } catch (refreshError) {
      markSessionActive(false);
      notifySessionExpired(refreshError);
      throw refreshError;
    }
  }

  return parseResponse(response);
}

async function postJson(endpoint, payload) {
  return requestWithAuth(endpoint, {
    method: "POST",
    body: JSON.stringify(payload),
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
    mobileCountry: mobileCountry || "+91",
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
  } finally {
    markSessionActive(false);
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