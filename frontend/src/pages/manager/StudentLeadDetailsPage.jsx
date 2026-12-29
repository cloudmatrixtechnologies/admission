import React, { useEffect, useState } from "react";
import "./StudentLeadDetails.css";

const RAW_API_BASE =
  (typeof import.meta !== "undefined" && import.meta.env?.VITE_API_BASE_URL) || "";

const STUDENTS_ENDPOINT = "/api/students";

function buildUrl(path) {
  const base = RAW_API_BASE.replace(/\/+$/, "");
  let cleanPath = path.startsWith("/") ? path : `/${path}`;

  if (/\/api$/i.test(base) && /^\/api(\/|$)/i.test(cleanPath)) {
    cleanPath = cleanPath.replace(/^\/api/i, "") || "/";
  }

  return `${base}${cleanPath}`;
}

function getAuthHeaders() {
  const token =
    (typeof globalThis !== "undefined" && globalThis.__AUTH_TOKEN__) || "";
  const headers = { Accept: "application/json" };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

function formatDate(value) {
  if (!value) return "—";
  const dt = new Date(value);
  if (Number.isNaN(dt.getTime())) return String(value);
  return dt.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function getInitials(name) {
  const parts = String(name || "ST")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return "ST";
  return parts
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join("");
}

function extractFamilyPayload(payload) {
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

function parseMarksDetails(raw) {
  if (Array.isArray(raw)) return raw;
  if (typeof raw === "string") {
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  return [];
}

export default function StudentLeadDetailsPage({
  student,
  familyDetails,
  currentUserRole = "Super Admin",
  onBack,
}) {
  const [studentData, setStudentData] = useState(student || null);
  const [familyData, setFamilyData] = useState(
    familyDetails || student?.family || null
  );
  const [loadingDetails, setLoadingDetails] = useState(false);

  useEffect(() => {
    setStudentData(student || null);
    setFamilyData(familyDetails || student?.family || null);
  }, [student, familyDetails]);

  useEffect(() => {
    const docId = student?.id || student?._id;
    if (!docId || String(docId).startsWith("reg-seed-")) return;

    let active = true;
    setLoadingDetails(true);

    const fetchOptions = {
      method: "GET",
      credentials: "include",
      headers: getAuthHeaders(),
    };

    Promise.all([
      fetch(buildUrl(`${STUDENTS_ENDPOINT}/${docId}`), fetchOptions)
        .then(async (res) => {
          if (!res.ok || !res.headers.get("content-type")?.includes("application/json")) {
            return null;
          }
          const json = await res.json();
          return json?.student || json?.data || null;
        })
        .catch(() => null),
      fetch(buildUrl(`${STUDENTS_ENDPOINT}/${docId}/family`), fetchOptions)
        .then(async (res) => {
          if (!res.ok || !res.headers.get("content-type")?.includes("application/json")) {
            return null;
          }
          const json = await res.json();
          return extractFamilyPayload(json);
        })
        .catch(() => null),
    ])
      .then(([fullStudent, fullFamily]) => {
        if (!active) return;
        if (fullStudent) {
          setStudentData((prev) => ({
            ...prev,
            ...fullStudent,
            family: fullFamily || fullStudent.family || prev?.family || null,
          }));
        }
        if (fullFamily) {
          setFamilyData(fullFamily);
        }
      })
      .finally(() => {
        if (active) setLoadingDetails(false);
      });

    return () => {
      active = false;
    };
  }, [student?.id, student?._id]);

  if (!studentData) {
    return (
      <div className="sld-page">
        <div className="sld-top-bar">
          <button type="button" onClick={onBack} className="sld-back-btn">
            ← Back to Leads
          </button>
        </div>
        <p className="sld-empty-note">No student record selected.</p>
      </div>
    );
  }

  const father = familyData?.father || {};
  const mother = familyData?.mother || {};
  const guardian = familyData?.guardian || {};
  const parentAccount = studentData?.parentAccount || {};
  const studentAccount = studentData?.studentAccount || {};
  const siblings = Array.isArray(familyData?.siblings) ? familyData.siblings : [];
  const educationHistory = Array.isArray(studentData?.educationHistory)
    ? studentData.educationHistory
    : [];
  const academic = studentData?.academic || {};

  const marksDetailsList = parseMarksDetails(academic?.marksDetails);
  const academicSummaryEntries = Object.entries(academic).filter(
    ([key]) => key !== "marksDetails"
  );
  const validEducationHistory = educationHistory.filter((edu) =>
    [
      edu?.level,
      edu?.qualification,
      edu?.degree,
      edu?.institution,
      edu?.schoolName,
      edu?.board,
      edu?.yearOfPassing,
      edu?.year,
      edu?.percentage,
      edu?.marks,
      edu?.score,
    ].some((val) => val != null && String(val).trim() !== "")
  );

  const primaryPhone =
    studentData?.mobileNumber ||
    studentData?.studentMobile ||
    studentAccount?.mobileNumber ||
    "—";

  const parentPhone =
    father?.mobileNumber ||
    mother?.mobileNumber ||
    guardian?.mobileNumber ||
    parentAccount?.mobileNumber ||
    "—";

  return (
    <div className="sld-page">
      <div className="sld-top-bar">
        <button type="button" onClick={onBack} className="sld-back-btn">
          ← Back to Leads
        </button>

        <div className="sld-badge-group">
          <span className="sld-id-pill">
            {studentData.studentId || studentData.id}
          </span>
          <span className="sld-status-pill">
            {studentData.status || "active"}
          </span>
          {loadingDetails && (
            <span className="sld-id-pill">Syncing details...</span>
          )}
        </div>
      </div>

      {/* Student Overview Header */}
      <div className="sld-hero-card">
        <div className="sld-hero-left">
          <div className="sld-avatar">{getInitials(studentData.fullName)}</div>
          <div>
            <h1 className="sld-student-name">{studentData.fullName || "—"}</h1>
            <p className="sld-student-meta">
              {currentUserRole} View • Registered on {formatDate(studentData.createdAt)}
            </p>
          </div>
        </div>
      </div>

      {/* Student Profile & Contact Details */}
      <div className="sld-grid-2">
        <div className="sld-section-card">
          <h2 className="sld-section-title">Student Information</h2>
          <div className="sld-info-grid">
            <div className="sld-info-item">
              <span className="sld-info-label">Student ID</span>
              <span className="sld-info-value">{studentData.studentId || "—"}</span>
            </div>
            <div className="sld-info-item">
              <span className="sld-info-label">Date of Birth</span>
              <span className="sld-info-value">{formatDate(studentData.dateOfBirth)}</span>
            </div>
            <div className="sld-info-item">
              <span className="sld-info-label">Gender</span>
              <span className="sld-info-value">{studentData.gender || "—"}</span>
            </div>
            <div className="sld-info-item">
              <span className="sld-info-label">Email</span>
              <span className="sld-info-value">{studentData.email || "—"}</span>
            </div>
            <div className="sld-info-item">
              <span className="sld-info-label">Student Mobile</span>
              <span className="sld-info-value">{primaryPhone}</span>
            </div>
            <div className="sld-info-item">
              <span className="sld-info-label">Religion / Community</span>
              <span className="sld-info-value">
                {[studentData.religion, studentData.community].filter(Boolean).join(" / ") || "—"}
              </span>
            </div>
            <div className="sld-info-item">
              <span className="sld-info-label">Caste / Mother Tongue</span>
              <span className="sld-info-value">
                {[studentData.caste, studentData.motherTongue].filter(Boolean).join(" / ") || "—"}
              </span>
            </div>
            <div className="sld-info-item">
              <span className="sld-info-label">Blood Group</span>
              <span className="sld-info-value">{studentData.bloodGroup || "—"}</span>
            </div>
          </div>
        </div>

        {/* Parent & Family Overview */}
        <div className="sld-section-card">
          <h2 className="sld-section-title">Parent &amp; Family Summary</h2>
          <div className="sld-info-grid">
            <div className="sld-info-item">
              <span className="sld-info-label">Parent Relationship</span>
              <span className="sld-info-value">
                {studentData.parentRelationship || "—"}
              </span>
            </div>
            <div className="sld-info-item">
              <span className="sld-info-label">Primary Parent Mobile</span>
              <span className="sld-info-value">{parentPhone}</span>
            </div>
            <div className="sld-info-item">
              <span className="sld-info-label">Annual Family Income</span>
              <span className="sld-info-value">
                {familyData?.annualFamilyIncome != null
                  ? `₹${Number(familyData.annualFamilyIncome).toLocaleString("en-IN")}`
                  : "—"}
              </span>
            </div>
            <div className="sld-info-item">
              <span className="sld-info-label">Total Family Members</span>
              <span className="sld-info-value">
                {familyData?.totalFamilyMembers ?? "—"}
              </span>
            </div>
            <div className="sld-info-item">
              <span className="sld-info-label">District / State</span>
              <span className="sld-info-value">
                {[familyData?.district, familyData?.state].filter(Boolean).join(", ") || "—"}
              </span>
            </div>
            <div className="sld-info-item">
              <span className="sld-info-label">Pincode</span>
              <span className="sld-info-value">{familyData?.pincode || "—"}</span>
            </div>
            <div className="sld-info-item">
              <span className="sld-info-label">Residential Address</span>
              <span className="sld-info-value">
                {familyData?.residentialAddress || "—"}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Father, Mother & Guardian Details */}
      <div className="sld-section-card">
        <h2 className="sld-section-title">Parents &amp; Guardian Details</h2>
        <div className="sld-parent-subgrid">
          <div className="sld-parent-box">
            <h3 className="sld-parent-box-title">Father Details</h3>
            <div className="sld-info-grid">
              <div className="sld-info-item">
                <span className="sld-info-label">Name</span>
                <span className="sld-info-value">
                  {father.fullName || parentAccount.fullName || "—"}
                </span>
              </div>
              <div className="sld-info-item">
                <span className="sld-info-label">Mobile</span>
                <span className="sld-info-value">
                  {father.mobileNumber || parentAccount.mobileNumber || "—"}
                </span>
              </div>
              <div className="sld-info-item">
                <span className="sld-info-label">Occupation</span>
                <span className="sld-info-value">{father.occupation || "—"}</span>
              </div>
              <div className="sld-info-item">
                <span className="sld-info-label">Education</span>
                <span className="sld-info-value">{father.education || "—"}</span>
              </div>
            </div>
          </div>

          <div className="sld-parent-box">
            <h3 className="sld-parent-box-title">Mother Details</h3>
            <div className="sld-info-grid">
              <div className="sld-info-item">
                <span className="sld-info-label">Name</span>
                <span className="sld-info-value">{mother.fullName || "—"}</span>
              </div>
              <div className="sld-info-item">
                <span className="sld-info-label">Mobile</span>
                <span className="sld-info-value">{mother.mobileNumber || "—"}</span>
              </div>
              <div className="sld-info-item">
                <span className="sld-info-label">Occupation</span>
                <span className="sld-info-value">{mother.occupation || "—"}</span>
              </div>
              <div className="sld-info-item">
                <span className="sld-info-label">Education</span>
                <span className="sld-info-value">{mother.education || "—"}</span>
              </div>
            </div>
          </div>

          {(guardian.fullName || guardian.mobileNumber) && (
            <div className="sld-parent-box">
              <h3 className="sld-parent-box-title">Guardian Details</h3>
              <div className="sld-info-grid">
                <div className="sld-info-item">
                  <span className="sld-info-label">Name</span>
                  <span className="sld-info-value">{guardian.fullName || "—"}</span>
                </div>
                <div className="sld-info-item">
                  <span className="sld-info-label">Relation</span>
                  <span className="sld-info-value">{guardian.relation || "—"}</span>
                </div>
                <div className="sld-info-item">
                  <span className="sld-info-label">Mobile</span>
                  <span className="sld-info-value">{guardian.mobileNumber || "—"}</span>
                </div>
                <div className="sld-info-item">
                  <span className="sld-info-label">Occupation</span>
                  <span className="sld-info-value">{guardian.occupation || "—"}</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Siblings (If Any) */}
      {siblings.length > 0 && (
        <div className="sld-section-card">
          <h2 className="sld-section-title">Siblings ({siblings.length})</h2>
          <div className="sld-table-wrap">
            <table className="sld-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Relation / Gender</th>
                  <th>Age / Class</th>
                  <th>Occupation / Institution</th>
                </tr>
              </thead>
              <tbody>
                {siblings.map((sib, i) => (
                  <tr key={sib._id || sib.id || i}>
                    <td>{sib.fullName || sib.name || "—"}</td>
                    <td>{sib.relation || sib.gender || "—"}</td>
                    <td>{sib.age || sib.classOrCourse || "—"}</td>
                    <td>{sib.occupation || sib.institution || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Academic & Education History */}
      {(academicSummaryEntries.length > 0 ||
        marksDetailsList.length > 0 ||
        validEducationHistory.length > 0) && (
        <div className="sld-section-card">
          <h2 className="sld-section-title">Academic &amp; Education History</h2>
          {academicSummaryEntries.length > 0 && (
            <div
              className="sld-info-grid"
              style={{
                marginBottom:
                  marksDetailsList.length > 0 || validEducationHistory.length > 0
                    ? "14px"
                    : 0,
              }}
            >
              {academicSummaryEntries.map(([key, val]) => (
                <div className="sld-info-item" key={key}>
                  <span className="sld-info-label">{key}</span>
                  <span className="sld-info-value">
                    {typeof val === "object" && val !== null
                      ? JSON.stringify(val)
                      : String(val ?? "—")}
                  </span>
                </div>
              ))}
            </div>
          )}

          {marksDetailsList.length > 0 && (
            <div
              className="sld-table-wrap"
              style={{ marginBottom: validEducationHistory.length > 0 ? "14px" : 0 }}
            >
              <table className="sld-table">
                <thead>
                  <tr>
                    <th>Subject</th>
                    <th>Marks Obtained</th>
                    <th>Maximum Marks</th>
                    <th>Percentage</th>
                  </tr>
                </thead>
                <tbody>
                  {marksDetailsList.map((m, idx) => (
                    <tr key={m._id || m.id || idx}>
                      <td>{m.subjectName || m.subject || "—"}</td>
                      <td>{m.marksObtained ?? m.marks ?? "—"}</td>
                      <td>{m.maximumMarks ?? m.total ?? "—"}</td>
                      <td>
                        {m.percentage != null ? `${m.percentage}%` : "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {validEducationHistory.length > 0 && (
            <div className="sld-table-wrap">
              <table className="sld-table">
                <thead>
                  <tr>
                    <th>Level / Qualification</th>
                    <th>Institution / Board</th>
                    <th>Year</th>
                    <th>Marks / Percentage</th>
                  </tr>
                </thead>
                <tbody>
                  {validEducationHistory.map((edu, idx) => (
                    <tr key={edu._id || edu.id || idx}>
                      <td>{edu.level || edu.qualification || edu.degree || "—"}</td>
                      <td>{edu.institution || edu.schoolName || edu.board || "—"}</td>
                      <td>{edu.yearOfPassing || edu.year || "—"}</td>
                      <td>{edu.percentage || edu.marks || edu.score || "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}