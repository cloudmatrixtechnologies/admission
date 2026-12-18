import React, { useEffect, useState } from "react";
import StudentLeadDetailsPage from "./StudentLeadDetailsPage";

const STORAGE_KEY = "admizan_registration_leads_v1";
const UPDATE_EVENT = "admizan:registration-leads-updated";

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

export default function RegistrationLeadsPage({ currentUserRole = "Super Admin" }) {
  const [records, setRecords] = useState(() => getRegistrationLeads());
  const [selectedStudent, setSelectedStudent] = useState(null);

  useEffect(() => {
    setRecords(getRegistrationLeads());
    return subscribeRegistrationLeads(setRecords);
  }, []);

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
        currentUserRole={currentUserRole}
        onBack={() => setSelectedStudent(null)}
      />
    );
  }

  return (
    <div
      style={{
        backgroundColor: "#ffffff",
        border: "1px solid #e2e8f0",
        borderRadius: "16px",
        padding: "20px 22px",
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: "16px",
          flexWrap: "wrap",
          gap: "10px",
        }}
      >
        <div>
          <h1 style={{ margin: 0, fontSize: "22px", fontWeight: 900, color: "#0f172a" }}>
            Registration Leads
          </h1>
          <p style={{ margin: "4px 0 0 0", fontSize: "13px", color: "#64748b" }}>
            Home page registered students &amp; parent details ({currentUserRole} View)
          </p>
        </div>
        <span style={{ fontSize: "13px", fontWeight: 800, color: "#1d4ed8" }}>
          Total: {records.length}
        </span>
      </div>

      {records.length === 0 ? (
        <p style={{ margin: 0, fontSize: "13.5px", color: "#64748b" }}>
          No student registrations yet. Register from the home page to view details here.
        </p>
      ) : (
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "13.5px" }}>
            <thead>
              <tr style={{ borderBottom: "1px solid #e2e8f0", textAlign: "left", color: "#475569" }}>
                <th style={{ padding: "10px" }}>Student ID</th>
                <th style={{ padding: "10px" }}>Student Name</th>
                <th style={{ padding: "10px" }}>Father Name</th>
                <th style={{ padding: "10px" }}>Mother Name</th>
                <th style={{ padding: "10px" }}>Parent Mobile</th>
                <th style={{ padding: "10px" }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {records.map((item) => {
                const father = item.family?.father || {};
                const mother = item.family?.mother || {};
                return (
                  <tr
                    key={item.studentId || item.id}
                    onClick={() => setSelectedStudent(item)}
                    style={{ borderBottom: "1px solid #f1f5f9", cursor: "pointer" }}
                  >
                    <td style={{ padding: "12px 10px", fontWeight: 700, color: "#1d4ed8" }}>
                      {item.studentId || item.id}
                    </td>
                    <td style={{ padding: "12px 10px", fontWeight: 700, color: "#0f172a" }}>
                      {item.fullName || "—"}
                    </td>
                    <td style={{ padding: "12px 10px" }}>{father.fullName || "—"}</td>
                    <td style={{ padding: "12px 10px" }}>{mother.fullName || "—"}</td>
                    <td style={{ padding: "12px 10px" }}>
                      {father.mobileNumber || mother.mobileNumber || item.mobileNumber || "—"}
                    </td>
                    <td style={{ padding: "12px 10px" }}>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedStudent(item);
                        }}
                        style={{
                          padding: "6px 12px",
                          borderRadius: "8px",
                          border: "none",
                          backgroundColor: "#2563eb",
                          color: "#ffffff",
                          fontWeight: 700,
                          fontSize: "12px",
                          cursor: "pointer",
                        }}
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