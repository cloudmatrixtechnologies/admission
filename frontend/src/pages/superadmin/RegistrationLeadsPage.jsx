import React, { useEffect, useRef, useState } from "react";
import "./RegistrationLeads.css";
import StudentLeadDetailsPage from "./StudentLeadDetailsPage";

const STORAGE_KEY = "admizan_registration_leads_v1";
const UPDATE_EVENT = "admizan:registration-leads-updated";

const RAW_API_BASE =
  (typeof import.meta !== "undefined" && import.meta.env?.VITE_API_BASE_URL) || "";

const STUDENTS_ENDPOINT = "/api/students";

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

async function fetchStudentsFromBackend() {
  const targetUrl = buildUrl(STUDENTS_ENDPOINT);
  const res = await fetch(targetUrl, {
    method: "GET",
    credentials: "include",
    headers: { Accept: "application/json" },
  });

  if (res.status === 401 || res.status === 403) {
    return { students: [], unauthorized: true };
  }

  if (!res.ok) {
    return { students: [], unauthorized: false };
  }

  const contentType = res.headers.get("content-type") || "";
  if (!contentType.includes("application/json")) {
    return { students: [], unauthorized: false };
  }

  const data = await res.json();
  const rawStudents = Array.isArray(data?.students)
    ? data.students
    : Array.isArray(data?.data)
    ? data.data
    : Array.isArray(data)
    ? data
    : [];

  const withFamily = await Promise.all(
    rawStudents.map(async (stu) => {
      const docId = stu.id || stu._id;
      let family = stu.family || null;

      if (!family && docId) {
        try {
          const famRes = await fetch(buildUrl(`${STUDENTS_ENDPOINT}/${docId}/family`), {
            method: "GET",
            credentials: "include",
            headers: { Accept: "application/json" },
          });
          if (famRes.ok && famRes.headers.get("content-type")?.includes("application/json")) {
            const famJson = await famRes.json();
            family = extractFamily(famJson);
          }
        } catch {
          // Ignore if no family document exists yet
        }
      }

      return {
        ...stu,
        id: docId || stu.studentId,
        family,
      };
    })
  );

  return { students: withFamily, unauthorized: false };
}

export default function RegistrationLeadsPage({ currentUserRole = "Super Admin" }) {
  const [records, setRecords] = useState(() => getRegistrationLeads());
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [loading, setLoading] = useState(false);
  const authBlockedRef = useRef(false);

  const syncFromBackend = async (activeRef = { current: true }, isManualRetry = false) => {
    if (!isManualRetry && authBlockedRef.current) {
      setRecords(getRegistrationLeads());
      return;
    }

    setLoading(true);
    try {
      const { students, unauthorized } = await fetchStudentsFromBackend();
      if (!activeRef.current) return;

      authBlockedRef.current = Boolean(unauthorized);

      const localLeads = getRegistrationLeads();
      const merged = new Map();
      [...students, ...localLeads].forEach((item, idx) => {
        const key = item.studentId || item.id || item._id || `stu-${idx}`;
        if (!merged.has(key)) merged.set(key, item);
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
        [...updatedLocal, ...prev].forEach((item, idx) => {
          const key = item.studentId || item.id || item._id || `stu-${idx}`;
          if (!merged.has(key)) merged.set(key, item);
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
            onClick={() => syncFromBackend({ current: true }, true)}
            className="rl-sync-btn"
          >
            {loading ? "Syncing..." : "Retry Sync"}
          </button>
          <span className="rl-total-badge">Total: {records.length}</span>
        </div>
      </div>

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