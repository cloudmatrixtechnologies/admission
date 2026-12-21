import React, { useEffect, useRef, useState } from "react";
import "./RegistrationLeads.css";
import StudentLeadDetailsPage from "./StudentLeadDetailsPage";

const STORAGE_KEY = "admizan_registration_leads_v1";
const UPDATE_EVENT = "admizan:registration-leads-updated";

const RAW_API_BASE =
  (typeof import.meta !== "undefined" &&
    (import.meta.env?.VITE_API_BASE_URL || import.meta.env?.VITE_API_URL)) ||
  "http://localhost:8000/api";

const TOKEN_STORAGE_KEYS = [
  "auth_token",
  "token",
  "accessToken",
  "admin_token",
];

const STUDENTS_ENDPOINT = "/api/students";

const STUDENTS_CACHE_TTL_MS = 60 * 1000;
const FAMILY_HIT_TTL_MS = 5 * 60 * 1000;
const FAMILY_MISS_TTL_MS = 60 * 1000;
const DEFAULT_RATE_LIMIT_COOLDOWN_MS = 60 * 1000;

let inFlightFetchPromise = null;
let lastSuccessfulStudents = null;
let lastFetchAt = 0;
let rateLimitUntil = 0;
const familyCache = new Map();

function getStoredAuthHeaders() {
  for (const key of TOKEN_STORAGE_KEYS) {
    try {
      const val =
        localStorage.getItem(key) || sessionStorage.getItem(key) || "";
      if (val) {
        return { Authorization: `Bearer ${val}` };
      }
    } catch {
      // Ignore storage access errors
    }
  }
  return {};
}

export function normalizeRoleKey(role) {
  return String(role || "")
    .replace(/[\s_-]+/g, "")
    .toLowerCase();
}

export function canViewRegistrationLeads(role) {
  const key = normalizeRoleKey(role);
  return key === "superadmin" || key === "manageradmin" || key === "manager";
}

export function getRegistrationLeads() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function addRegistrationLead(record) {
  const current = getRegistrationLeads();
  const next = [record, ...current];
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    window.dispatchEvent(new CustomEvent(UPDATE_EVENT, { detail: next }));
  } catch {
    // Ignore storage quota errors
  }
  return next;
}

export function subscribeRegistrationLeads(callback) {
  const handler = () => callback(getRegistrationLeads());
  window.addEventListener(UPDATE_EVENT, handler);
  window.addEventListener("storage", handler);
  return () => {
    window.removeEventListener(UPDATE_EVENT, handler);
    window.removeEventListener("storage", handler);
  };
}

function buildUrl(path) {
  const base = RAW_API_BASE.replace(/\/+$/, "");
  let cleanPath = path.startsWith("/") ? path : `/${path}`;

  if (/\/api$/i.test(base) && /^\/api(\/|$)/i.test(cleanPath)) {
    cleanPath = cleanPath.replace(/^\/api/i, "") || "/";
  }

  return `${base}${cleanPath}`;
}

function extractFamily(payload) {
  if (!payload || typeof payload !== "object") return null;
  if (payload.family && typeof payload.family === "object") return payload.family;
  if (payload.data && typeof payload.data === "object") {
    return payload.data.family || payload.data;
  }
  if (
    payload.father ||
    payload.mother ||
    payload.guardian ||
    payload.siblings ||
    payload.residentialAddress
  ) {
    return payload;
  }
  return null;
}

function getRateLimitCooldownMs(res) {
  const retryAfter = res.headers.get("retry-after");
  if (retryAfter) {
    const seconds = Number(retryAfter);
    if (!Number.isNaN(seconds) && seconds > 0) {
      return Math.min(seconds * 1000, 15 * 60 * 1000);
    }
    const dateMs = Date.parse(retryAfter);
    if (!Number.isNaN(dateMs)) {
      const diff = dateMs - Date.now();
      if (diff > 0) return Math.min(diff, 15 * 60 * 1000);
    }
  }
  return DEFAULT_RATE_LIMIT_COOLDOWN_MS;
}

async function fetchStudentsFromBackend(isManualRetry = false) {
  const now = Date.now();

  if (now < rateLimitUntil) {
    return {
      students: lastSuccessfulStudents || [],
      unauthorized: false,
      rateLimited: true,
    };
  }

  if (
    !isManualRetry &&
    lastSuccessfulStudents !== null &&
    now - lastFetchAt < STUDENTS_CACHE_TTL_MS
  ) {
    return {
      students: lastSuccessfulStudents,
      unauthorized: false,
      rateLimited: false,
    };
  }

  if (inFlightFetchPromise) {
    return inFlightFetchPromise;
  }

  inFlightFetchPromise = (async () => {
    try {
      const targetUrl = buildUrl(STUDENTS_ENDPOINT);
      const authHeaders = getStoredAuthHeaders();
      const res = await fetch(targetUrl, {
        method: "GET",
        credentials: "include",
        headers: {
          Accept: "application/json",
          ...authHeaders,
        },
      });

      if (res.status === 429) {
        rateLimitUntil = Date.now() + getRateLimitCooldownMs(res);
        return {
          students: lastSuccessfulStudents || [],
          unauthorized: false,
          rateLimited: true,
        };
      }

      if (res.status === 401 || res.status === 403) {
        return { students: [], unauthorized: true, rateLimited: false };
      }

      if (!res.ok) {
        return {
          students: lastSuccessfulStudents || [],
          unauthorized: false,
          rateLimited: false,
        };
      }

      const contentType = res.headers.get("content-type") || "";
      if (!contentType.includes("application/json")) {
        return {
          students: lastSuccessfulStudents || [],
          unauthorized: false,
          rateLimited: false,
        };
      }

      const data = await res.json();
      const rawStudents = Array.isArray(data?.students)
        ? data.students
        : Array.isArray(data?.data)
        ? data.data
        : Array.isArray(data)
        ? data
        : [];

      const withFamily = [];
      let rateLimited = false;
      let unauthorized = false;

      for (const stu of rawStudents) {
        const docId = stu.id || stu._id;
        const cacheKey = docId ? String(docId) : "";
        let family = stu.family || null;

        if (!family && cacheKey && !rateLimited && !unauthorized) {
          const cached = familyCache.get(cacheKey);
          const isValidCache =
            cached &&
            cached.expiresAt > Date.now() &&
            !(isManualRetry && cached.value === null);

          if (isValidCache) {
            family = cached.value;
          } else {
            try {
              const famRes = await fetch(
                buildUrl(`${STUDENTS_ENDPOINT}/${docId}/family`),
                {
                  method: "GET",
                  credentials: "include",
                  headers: {
                    Accept: "application/json",
                    ...authHeaders,
                  },
                }
              );

              if (famRes.status === 429) {
                rateLimitUntil = Date.now() + getRateLimitCooldownMs(famRes);
                rateLimited = true;
              } else if (famRes.status === 401) {
                unauthorized = true;
              } else if (famRes.status === 403 || famRes.status === 404) {
                familyCache.set(cacheKey, {
                  value: null,
                  expiresAt: Date.now() + FAMILY_MISS_TTL_MS,
                });
              } else if (
                famRes.ok &&
                famRes.headers.get("content-type")?.includes("application/json")
              ) {
                const famJson = await famRes.json();
                family = extractFamily(famJson);
                familyCache.set(cacheKey, {
                  value: family,
                  expiresAt: Date.now() + FAMILY_HIT_TTL_MS,
                });
              }
            } catch {
              // Ignore if no family document exists yet
            }
          }
        }

        withFamily.push({
          ...stu,
          id: docId || stu.studentId,
          family,
        });
      }

      if (!unauthorized) {
        lastSuccessfulStudents = withFamily;
        if (!rateLimited) {
          lastFetchAt = Date.now();
        }
      }

      return { students: withFamily, unauthorized, rateLimited };
    } catch {
      return {
        students: lastSuccessfulStudents || [],
        unauthorized: false,
        rateLimited: false,
      };
    } finally {
      inFlightFetchPromise = null;
    }
  })();

  return inFlightFetchPromise;
}

export default function RegistrationLeadsPage({ currentUserRole = "Super Admin" }) {
  const [records, setRecords] = useState(() => getRegistrationLeads());
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [loading, setLoading] = useState(false);
  const [rateLimitNotice, setRateLimitNotice] = useState("");
  const authBlockedRef = useRef(false);

  const syncFromBackend = async (activeRef = { current: true }, isManualRetry = false) => {
    if (!isManualRetry && authBlockedRef.current) {
      setRecords(getRegistrationLeads());
      return;
    }

    setLoading(true);
    try {
      const { students, unauthorized, rateLimited } =
        await fetchStudentsFromBackend(isManualRetry);
      if (!activeRef.current) return;

      authBlockedRef.current = Boolean(unauthorized);
      setRateLimitNotice(
        rateLimited
          ? "Too many requests. Sync paused briefly—please wait a minute before retrying."
          : ""
      );

      const localLeads = getRegistrationLeads();
      const merged = new Map();
      [...students, ...localLeads].forEach((item, idx) => {
        const key = item.studentId || item.id || item._id || `stu-${idx}`;
        if (!merged.has(key)) {
          merged.set(key, item);
        } else {
          const existing = merged.get(key);
          if (!existing.family && item.family) {
            merged.set(key, { ...existing, family: item.family });
          }
        }
      });

      setRecords(Array.from(merged.values()));
    } catch {
      if (!activeRef.current) return;
      setRecords(getRegistrationLeads());
    } finally {
      if (activeRef.current) setLoading(false);
    }
  };

  useEffect(() => {
    if (!canViewRegistrationLeads(currentUserRole)) return;

    const activeRef = { current: true };
    syncFromBackend(activeRef, false);

    const unsubscribe = subscribeRegistrationLeads((updatedLocal) => {
      if (!activeRef.current) return;
      setRecords((prev) => {
        const merged = new Map();
        [...prev, ...updatedLocal].forEach((item, idx) => {
          const key = item.studentId || item.id || item._id || `stu-${idx}`;
          if (!merged.has(key)) {
            merged.set(key, item);
          } else {
            const existing = merged.get(key);
            if (!existing.family && item.family) {
              merged.set(key, { ...existing, family: item.family });
            }
          }
        });
        return Array.from(merged.values());
      });
    });

    return () => {
      activeRef.current = false;
      unsubscribe();
    };
  }, [currentUserRole]);

  if (!canViewRegistrationLeads(currentUserRole)) {
    return (
      <div className="sld-restricted-card">
        <h2 className="sld-restricted-title">Access Restricted</h2>
        <p className="sld-restricted-desc">
          Registration Leads are available only for Super Admin and Manager Admin.
        </p>
      </div>
    );
  }

  if (selectedStudent) {
    return (
      <StudentLeadDetailsPage
        student={selectedStudent}
        familyDetails={selectedStudent.family}
        currentUserRole={currentUserRole}
        onBack={() => setSelectedStudent(null)}
      />
    );
  }

  return (
    <div className="rl-card">
      <div className="rl-header">
        <div>
          <h1 className="rl-title">Registration Leads</h1>
          <p className="rl-subtitle">
            Registered students &amp; parent details ({currentUserRole} View)
          </p>
        </div>

        <div className="rl-header-actions">
          <button
            type="button"
            disabled={loading}
            onClick={() => syncFromBackend({ current: true }, true)}
            className="rl-sync-btn"
          >
            {loading ? "Syncing..." : "Retry Sync"}
          </button>
          <span className="rl-total-badge">Total: {records.length}</span>
        </div>
      </div>

      {rateLimitNotice && <p className="rl-empty-text">{rateLimitNotice}</p>}

      {loading && records.length === 0 ? (
        <p className="rl-empty-text">Loading registration leads...</p>
      ) : records.length === 0 ? (
        <p className="rl-empty-text">
          No registered students found yet. Log in to backend or submit a registration.
        </p>
      ) : (
        <div className="rl-table-wrap">
          <table className="rl-table">
            <thead>
              <tr>
                <th>Student ID</th>
                <th>Student Name</th>
                <th>Father Name</th>
                <th>Mother Name</th>
                <th>Parent Mobile</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {records.map((item, idx) => {
                const father = item.family?.father || item.parentAccount || {};
                const mother = item.family?.mother || {};
                return (
                  <tr
                    key={item.studentId || item.id || item._id || idx}
                    onClick={() => setSelectedStudent(item)}
                    className="rl-row"
                  >
                    <td className="rl-id-cell">
                      {item.studentId || item.id || item._id}
                    </td>
                    <td className="rl-name-cell">{item.fullName || "—"}</td>
                    <td>{father.fullName || "—"}</td>
                    <td>{mother.fullName || "—"}</td>
                    <td>
                      {father.mobileNumber ||
                        mother.mobileNumber ||
                        item.studentMobile ||
                        item.mobileNumber ||
                        "—"}
                    </td>
                    <td>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedStudent(item);
                        }}
                        className="rl-view-btn"
                      >
                        View
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}