// frontend/src/services/superAdminApi.js
const API_ROOT = (
  import.meta.env.VITE_API_BASE_URL ||
  (import.meta.env.VITE_API_URL
    ? `${import.meta.env.VITE_API_URL.replace(/\/+$/, "")}/api`
    : "http://localhost:8000/api")
).replace(/\/+$/, "");

const SUPER_ADMIN_BASE = `${API_ROOT}/superAdmin`;

const TOKEN_STORAGE_KEYS = [
  "auth_token",
  "token",
  "accessToken",
  "admin_token",
];

const ALLOWED_ADMIN_ROLES = new Set([
  "managerAdmin",
  "collegeAdmin",
  "consultationAdmin",
  "telecaller",
]);

const ALLOWED_ADMIN_STATUSES = new Set(["active", "blocked"]);

const ROLE_PERMISSION_KEYS = {
  managerAdmin: [
    "viewAllLeads",
    "updateLeads",
    "viewStudents",
    "viewCertificates",
    "manageFollowUps",
  ],
  telecaller: ["viewAssignedLeads", "updateLeads", "manageFollowUps"],
  collegeAdmin: [
    "viewAssignedLeads",
    "updateLeads",
    "acceptCollegeLeads",
    "viewStudents",
    "viewCertificates",
  ],
  consultationAdmin: [
    "viewAssignedLeads",
    "updateLeads",
    "acceptConsultationLeads",
    "manageFollowUps",
  ],
};

let onUnauthorizedHandler = null;
export const setSuperAdminUnauthorizedHandler = (fn) => {
  onUnauthorizedHandler = typeof fn === "function" ? fn : null;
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

function normalizeAdminRecord(doc) {
  if (!doc || typeof doc !== "object") return null;

  const id = String(doc.id || doc._id || "");
  const role = doc.role || "";
  const fullName = doc.fullName || doc.name || "";

  const roleLabelMap = {
    managerAdmin: "Manager Admin",
    collegeAdmin: "College Admin",
    consultationAdmin: "Consultation Admin",
    telecaller: "Telecaller",
  };

  return {
    ...doc,
    id,
    fullName,
    name: fullName,
    role,
    type: doc.type || roleLabelMap[role] || role,
    status: doc.status || "active",
    permissions:
      doc.permissions && typeof doc.permissions === "object"
        ? doc.permissions
        : {},
    mustChangePassword: Boolean(doc.mustChangePassword),
  };
}

async function requestSuperAdmin(path, options = {}) {
  const token = getStoredAuthToken();

  const res = await fetch(`${SUPER_ADMIN_BASE}${path}`, {
    ...options,
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      "X-CSRF-Protection": "1",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && onUnauthorizedHandler) {
      onUnauthorizedHandler(data);
    }

    const err = new Error(
      data.message || `Super Admin request failed (${res.status})`
    );
    err.status = res.status;
    err.errors = Array.isArray(data.errors) ? data.errors : [];
    throw err;
  }

  return data;
}

export const superAdminApi = {
  async listAdmins(params = {}) {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v === undefined || v === null || v === "" || v === "All") return;
      if (k === "role" && !ALLOWED_ADMIN_ROLES.has(v)) return;
      if (k === "status" && !ALLOWED_ADMIN_STATUSES.has(v)) return;
      qs.set(k, String(v));
    });

    const suffix = qs.toString() ? `?${qs.toString()}` : "";
    const data = await requestSuperAdmin(`/admins${suffix}`, { method: "GET" });
    const list = Array.isArray(data.admins)
      ? data.admins
      : Array.isArray(data.data)
      ? data.data
      : [];

    return list.map(normalizeAdminRecord).filter(Boolean);
  },

  async createAdmin(payload = {}) {
    const body = {
      fullName: payload.fullName?.trim(),
      mobileNumber: payload.mobileNumber?.trim(),
      role: payload.role,
      passwordMode: payload.passwordMode || "auto",
      ...(payload.mobileCountry
        ? { mobileCountry: String(payload.mobileCountry).trim().toUpperCase() }
        : {}),
      ...(payload.passwordMode === "manual" && payload.password
        ? { password: payload.password }
        : {}),
    };

    const data = await requestSuperAdmin("/admins", {
      method: "POST",
      body: JSON.stringify(body),
    });

    const admin = normalizeAdminRecord(data.admin || data.data || data);
    if (admin && data.temporaryPassword && !admin.temporaryPassword) {
      admin.temporaryPassword = data.temporaryPassword;
    }
    return admin;
  },

  async updateAdmin(adminId, payload = {}) {
    if (!adminId) throw new Error("Admin ID is required.");

    const body = {};
    if (payload.fullName !== undefined) {
      body.fullName = String(payload.fullName).trim();
    }
    if (payload.mobileNumber !== undefined) {
      body.mobileNumber = String(payload.mobileNumber).trim();
    }
    if (payload.mobileCountry !== undefined && payload.mobileCountry !== "") {
      body.mobileCountry = String(payload.mobileCountry).trim().toUpperCase();
    }
    if (payload.status !== undefined) body.status = payload.status;

    const data = await requestSuperAdmin(
      `/admins/${encodeURIComponent(adminId)}`,
      {
        method: "PATCH",
        body: JSON.stringify(body),
      }
    );

    return normalizeAdminRecord(data.admin || data.data || data);
  },

  async updateAdminStatus(adminId, status) {
    if (!adminId) throw new Error("Admin ID is required.");
    if (!ALLOWED_ADMIN_STATUSES.has(status)) {
      throw new Error('Status must be "active" or "blocked".');
    }

    const data = await requestSuperAdmin(
      `/admins/${encodeURIComponent(adminId)}/status`,
      {
        method: "PATCH",
        body: JSON.stringify({ status }),
      }
    );

    return normalizeAdminRecord(data.admin || data.data || data);
  },

  async updateAdminPermissions(adminId, permissions = {}, role = "") {
    if (!adminId) throw new Error("Admin ID is required.");

    const allowedKeys = role ? ROLE_PERMISSION_KEYS[role] : null;
    const cleanedPermissions = Object.fromEntries(
      Object.entries(permissions).filter(
        ([key, value]) =>
          typeof value === "boolean" &&
          (!allowedKeys || allowedKeys.includes(key))
      )
    );

    const data = await requestSuperAdmin(
      `/admins/${encodeURIComponent(adminId)}/permissions`,
      {
        method: "PATCH",
        body: JSON.stringify({ permissions: cleanedPermissions }),
      }
    );

    return normalizeAdminRecord(data.admin || data.data || data);
  },
};

export default superAdminApi;