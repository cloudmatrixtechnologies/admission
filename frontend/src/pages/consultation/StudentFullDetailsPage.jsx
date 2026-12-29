import React, { useEffect, useMemo, useState } from "react";
import "./StudentLeadDetails.css";
import "./StudentFullDetailsPage.css";
import { documentsApi } from "../../services/apiClient";

const RAW_API_BASE =
  (typeof import.meta !== "undefined" && import.meta.env?.VITE_API_BASE_URL) ||
  "";

const STUDENTS_ENDPOINT = "/api/students";
const TOKEN_KEYS = ["auth_token", "token", "accessToken", "admin_token"];

const DEFAULT_DOCUMENT_SLOTS = [
  {
    key: "tenthMarksheet",
    title: "10th Marksheet",
    sub: "SSLC Original / Scanned Copy",
  },
  {
    key: "twelfthMarksheet",
    title: "12th Marksheet",
    sub: "HSC Original / Scanned Copy",
  },
  {
    key: "aadhaarCard",
    title: "Aadhaar Card",
    sub: "Government ID Proof",
  },
  {
    key: "communityCertificate",
    title: "Community Certificate",
    sub: "Category / Caste Proof",
  },
  {
    key: "transferCertificate",
    title: "Transfer Certificate (TC)",
    sub: "Last Attended Institution",
  },
];

function canonicalDocKey(str = "") {
  return String(str).trim().toLowerCase().replace(/[^a-z0-9]/g, "");
}

function isImageDoc(doc) {
  const mime = String(doc?.originalMimeType || doc?.mimeType || "").toLowerCase();
  const name = String(doc?.originalFileName || doc?.fileName || "").toLowerCase();
  return mime.startsWith("image/") || /\.(jpg|jpeg|png|webp)$/.test(name);
}

function getStoredToken() {
  for (const key of TOKEN_KEYS) {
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

function buildUrl(path) {
  const base = RAW_API_BASE.replace(/\/+$/, "");
  let cleanPath = path.startsWith("/") ? path : `/${path}`;

  if (/\/api$/i.test(base) && /^\/api(\/|$)/i.test(cleanPath)) {
    cleanPath = cleanPath.replace(/^\/api/i, "") || "/";
  }

  return `${base}${cleanPath}`;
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

function normalizeLabelList(items) {
  if (!Array.isArray(items)) return [];
  return items
    .map((item) => {
      if (typeof item === "string") return item;
      if (item && typeof item === "object") {
        return (
          item.collegeName ||
          item.courseName ||
          item.name ||
          item.title ||
          item.code ||
          ""
        );
      }
      return "";
    })
    .filter(Boolean);
}

export default function StudentLeadDetailsPage({
  student,
  lead = null,
  familyDetails = null,
  admittedLeads = [],
  currentUserRole = "Consultation Admin",
  onBack,
  onSelectStudent,
}) {
  const initialRecord = useMemo(() => {
    const leadStudent =
      lead?.student && typeof lead.student === "object" ? lead.student : null;
    const base = student && typeof student === "object" ? student : leadStudent;
    if (!base && !lead) return null;

    return {
      ...(leadStudent || {}),
      ...(base || {}),
      id:
        base?.id ||
        base?._id ||
        leadStudent?._id ||
        leadStudent?.id ||
        lead?.studentId ||
        lead?.id ||
        "",
      studentId:
        base?.studentId ||
        base?.studentCode ||
        leadStudent?.studentId ||
        lead?.studentCode ||
        lead?.id ||
        "",
      fullName:
        base?.fullName ||
        base?.name ||
        leadStudent?.fullName ||
        lead?.studentName ||
        "—",
      status: lead?.status || base?.status || "active",
      leadStatus: lead?.status || base?.leadStatus || "—",
      reviewRemarks: lead?.reviewRemarks || base?.reviewRemarks || "",
      createdAt: base?.createdAt || lead?.createdAt || null,
    };
  }, [student, lead]);

  const [studentData, setStudentData] = useState(initialRecord);
  const [familyData, setFamilyData] = useState(
    familyDetails || initialRecord?.family || null
  );
  const [loadingDetails, setLoadingDetails] = useState(false);
  const [showAdmittedTable, setShowAdmittedTable] = useState(false);

  const [backendDocuments, setBackendDocuments] = useState([]);
  const [loadingDocs, setLoadingDocs] = useState(false);
  const [docActionKey, setDocActionKey] = useState("");
  const [previewDoc, setPreviewDoc] = useState(null);
  const [isScreenBlurred, setIsScreenBlurred] = useState(false);

  const docStudentId =
    student?.id ||
    student?._id ||
    lead?.student?._id ||
    lead?.student?.id ||
    lead?.studentId ||
    student?.studentId ||
    "";

  const closePreview = () => {
    setPreviewDoc((prev) => {
      if (prev?.isObjectUrl && prev?.url) {
        URL.revokeObjectURL(prev.url);
      }
      return null;
    });
  };

  useEffect(() => {
    setStudentData(initialRecord);
    setFamilyData(familyDetails || initialRecord?.family || null);
  }, [initialRecord, familyDetails]);

  useEffect(() => {
    const docId =
      student?.id ||
      student?._id ||
      lead?.student?._id ||
      lead?.student?.id ||
      lead?.studentId ||
      "";
    if (!docId || String(docId).startsWith("reg-seed-")) return;

    let active = true;
    setLoadingDetails(true);

    const token = getStoredToken();
    const fetchOptions = {
      method: "GET",
      credentials: "include",
      headers: {
        Accept: "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    };

    Promise.all([
      fetch(buildUrl(`${STUDENTS_ENDPOINT}/${docId}`), fetchOptions)
        .then(async (res) => {
          if (
            !res.ok ||
            !res.headers.get("content-type")?.includes("application/json")
          ) {
            return null;
          }
          const json = await res.json();
          return json?.student || json?.data || null;
        })
        .catch(() => null),
      fetch(buildUrl(`${STUDENTS_ENDPOINT}/${docId}/family`), fetchOptions)
        .then(async (res) => {
          if (
            !res.ok ||
            !res.headers.get("content-type")?.includes("application/json")
          ) {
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
  }, [student?.id, student?._id, lead?.studentId, lead?.student?._id]);

  useEffect(() => {
    if (!docStudentId || String(docStudentId).startsWith("reg-seed-")) {
      setBackendDocuments([]);
      return;
    }

    let active = true;
    setLoadingDocs(true);

    documentsApi
      .listDocuments(docStudentId)
      .then((list) => {
        if (!active) return;
        setBackendDocuments(Array.isArray(list) ? list : []);
      })
      .catch(() => {
        if (!active) return;
        setBackendDocuments([]);
      })
      .finally(() => {
        if (active) setLoadingDocs(false);
      });

    return () => {
      active = false;
    };
  }, [docStudentId]);

  useEffect(() => {
    if (!previewDoc) {
      setIsScreenBlurred(false);
      return;
    }

    const handleKeyDown = (e) => {
      const key = String(e.key || "").toLowerCase();
      const ctrlOrMeta = e.ctrlKey || e.metaKey;

      if (e.key === "PrintScreen") {
        e.preventDefault();
        setIsScreenBlurred(true);
        try {
          navigator.clipboard?.writeText("");
        } catch {
          // Ignore clipboard errors
        }
        setTimeout(() => setIsScreenBlurred(false), 1500);
        return;
      }

      if (ctrlOrMeta && ["s", "p", "c", "u", "x"].includes(key)) {
        e.preventDefault();
        e.stopPropagation();
      }
    };

    const handleBlur = () => setIsScreenBlurred(true);
    const handleFocus = () => setIsScreenBlurred(false);
    const handleVisibilityChange = () => {
      setIsScreenBlurred(document.hidden);
    };

    window.addEventListener("keydown", handleKeyDown, true);
    window.addEventListener("blur", handleBlur);
    window.addEventListener("focus", handleFocus);
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      window.removeEventListener("keydown", handleKeyDown, true);
      window.removeEventListener("blur", handleBlur);
      window.removeEventListener("focus", handleFocus);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [previewDoc]);

  const documentSlots = useMemo(() => {
    const defaultByKey = new Map(
      DEFAULT_DOCUMENT_SLOTS.map((s) => [canonicalDocKey(s.title), s])
    );

    const slotMap = new Map(
      DEFAULT_DOCUMENT_SLOTS.map((s) => [
        s.key,
        { ...s, isCustom: false, doc: null },
      ])
    );
    const customDocs = [];

    const ordered = [...backendDocuments].reverse();
    for (const doc of ordered) {
      const docId = doc?.id || doc?._id;
      const canonicalType = canonicalDocKey(doc?.documentType || doc?.title || "");
      const matchedDefault = defaultByKey.get(canonicalType);

      if (matchedDefault) {
        slotMap.set(matchedDefault.key, {
          ...matchedDefault,
          isCustom: false,
          doc: { ...doc, id: docId },
        });
      } else {
        const existingIdx = customDocs.findIndex(
          (item) =>
            (item.doc?.id && item.doc.id === docId) ||
            canonicalDocKey(item.title) === canonicalType
        );
        const mapped = {
          key: `custom_${docId || customDocs.length}`,
          title: doc?.documentType || "Additional Certificate",
          sub: "Additional / Extra-Curricular Certificate",
          isCustom: true,
          doc: { ...doc, id: docId },
        };
        if (existingIdx >= 0) {
          customDocs[existingIdx] = mapped;
        } else {
          customDocs.push(mapped);
        }
      }
    }

    return [...Array.from(slotMap.values()), ...customDocs];
  }, [backendDocuments]);

  const handlePreviewDoc = async (slot) => {
    const doc = slot?.doc;
    const docId = doc?.id || doc?._id;
    if (!doc || !docStudentId || !docId) return;

    const actionId = `view_${docId}`;
    setDocActionKey(actionId);
    try {
      const result = await documentsApi.getViewBlobUrl(docStudentId, docId);
      if (!result?.url) {
        window.alert(
          result?.status === 403
            ? "You do not have permission to view this document."
            : "Document preview is not available right now."
        );
        return;
      }

      const resolvedMime =
        result.mimeType || doc.originalMimeType || doc.mimeType || "";
      setPreviewDoc({
        title: slot.title,
        fileName: doc.originalFileName || doc.fileName || slot.title,
        mimeType: resolvedMime,
        url: result.url,
        isObjectUrl: Boolean(result.isObjectUrl),
        isImage:
          String(resolvedMime).toLowerCase().startsWith("image/") ||
          isImageDoc(doc),
        doc,
      });
    } catch (err) {
      window.alert(err?.message || "Unable to load document preview.");
    } finally {
      setDocActionKey("");
    }
  };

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

  if (showAdmittedTable) {
    return (
      <div className="sfd-container">
        <div className="sfd-top-bar">
          <button
            type="button"
            onClick={() => setShowAdmittedTable(false)}
            className="sfd-back-btn"
          >
            <span>← Back to Student Full Details</span>
          </button>

          <button type="button" onClick={onBack} className="sfd-back-btn">
            <span>← All Leads</span>
          </button>
        </div>

        <div className="clp-table-card">
          <div className="sfd-card-header">
            <div>
              <h2 className="sfd-header-title">Admitted Leads</h2>
              <p className="sfd-header-sub">
                Accepted applications marked as Admitted
              </p>
            </div>
            <span className="sfd-accepted-pill">
              {admittedLeads.length} Admitted
            </span>
          </div>

          <div className="clp-table-scroll">
            <table className="clp-table">
              <thead>
                <tr>
                  <th className="first">#</th>
                  <th>Student ID</th>
                  <th>10th Marks</th>
                  <th>12th Marks</th>
                  <th>Interested Courses</th>
                  <th className="center">Status</th>
                  <th className="right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {admittedLeads.length === 0 ? (
                  <tr>
                    <td colSpan="7" style={{ textAlign: "center" }}>
                      No admitted leads found.
                    </td>
                  </tr>
                ) : (
                  admittedLeads.map((row, index) => {
                    const rowCourses = Array.isArray(row.allInterestedCourses)
                      ? row.allInterestedCourses
                      : normalizeLabelList(row.interestedCourses);

                    return (
                      <tr key={row.studentId || row.id || index}>
                        <td className="first">{index + 1}</td>
                        <td className="id-cell">{row.studentId || row.id}</td>
                        <td>
                          <div style={{ fontWeight: 700, color: "#0f172a" }}>
                            {row.total10 ?? "—"}
                          </div>
                          {row.percentage10 != null && (
                            <div style={{ fontSize: "11px", color: "#64748b" }}>
                              ({row.percentage10}%)
                            </div>
                          )}
                        </td>
                        <td>
                          <div style={{ fontWeight: 700, color: "#0f172a" }}>
                            {row.total12 ?? "—"}
                          </div>
                          {row.percentage12 != null && (
                            <div style={{ fontSize: "11px", color: "#64748b" }}>
                              ({row.percentage12}%)
                            </div>
                          )}
                        </td>
                        <td style={{ fontWeight: 600, color: "#334155" }}>
                          {rowCourses.length > 0 ? rowCourses.join(", ") : "—"}
                        </td>
                        <td className="center">
                          <span className="sfd-accepted-pill">Admitted</span>
                        </td>
                        <td className="right">
                          <button
                            type="button"
                            onClick={() => {
                              setShowAdmittedTable(false);
                              if (onSelectStudent) onSelectStudent(row);
                            }}
                            className="clp-btn-view"
                          >
                            View
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  const father = familyData?.father || {};
  const mother = familyData?.mother || {};
  const guardian = familyData?.guardian || {};
  const parentAccount =
    studentData?.parentAccount || studentData?.parentUser || {};
  const studentAccount = studentData?.studentAccount || {};
  const siblings = Array.isArray(familyData?.siblings)
    ? familyData.siblings
    : [];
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

  const marks10 = Array.isArray(studentData?.marks10)
    ? studentData.marks10
    : [];
  const marks12 = Array.isArray(studentData?.marks12)
    ? studentData.marks12
    : [];
  const certificates = Array.isArray(studentData?.certificates)
    ? studentData.certificates
    : [];

  const interestedCoursesList =
    Array.isArray(studentData?.allInterestedCourses) &&
    studentData.allInterestedCourses.length > 0
      ? studentData.allInterestedCourses
      : normalizeLabelList(
          lead?.interestedCourses || studentData?.interestedCourses
        );

  const interestedCollegesList =
    Array.isArray(studentData?.allInterestedColleges) &&
    studentData.allInterestedColleges.length > 0
      ? studentData.allInterestedColleges
      : normalizeLabelList(
          lead?.interestedColleges || studentData?.interestedColleges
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

  const displayName =
    studentData.fullName || studentData.name || "Student Record";

  const uploadedDocsCount = documentSlots.filter((s) => Boolean(s.doc)).length;
  const watermarkText = `${currentUserRole} • VIEW ONLY • ${
    studentData.studentId || studentData.id || ""
  }`;
  const pdfViewerUrl = previewDoc?.url
    ? `${previewDoc.url}${
        previewDoc.url.includes("#") ? "&" : "#"
      }toolbar=0&navpanes=0&scrollbar=0`
    : "";

  return (
    <div className="sld-page">
      <div className="sld-top-bar">
        <button type="button" onClick={onBack} className="sld-back-btn">
          ← Back to Leads
        </button>

        <div className="sld-badge-group">
          <span className="sld-id-pill">
            {studentData.studentId || studentData.id || "—"}
          </span>
          <span className="sld-status-pill">
            {studentData.leadStatus || studentData.status || "active"}
          </span>
          {loadingDetails && (
            <span className="sld-id-pill">Syncing details...</span>
          )}
          {admittedLeads.length > 0 && (
            <button
              type="button"
              onClick={() => setShowAdmittedTable(true)}
              className="sfd-accepted-pill"
              style={{ border: "none", cursor: "pointer" }}
            >
              Admitted Leads ({admittedLeads.length}) →
            </button>
          )}
        </div>
      </div>

      {/* Student Overview Header */}
      <div className="sld-hero-card">
        <div className="sld-hero-left">
          <div className="sld-avatar">{getInitials(displayName)}</div>
          <div>
            <h1 className="sld-student-name">{displayName}</h1>
            <p className="sld-student-meta">
              {currentUserRole} View • Registered on{" "}
              {formatDate(studentData.createdAt)}
            </p>
          </div>
        </div>
      </div>

      {/* Consultation Lead Summary */}
      {(lead || studentData.reviewRemarks) && (
        <div className="sld-section-card">
          <h2 className="sld-section-title">Consultation Lead Summary</h2>
          <div className="sld-info-grid">
            <div className="sld-info-item">
              <span className="sld-info-label">Lead ID</span>
              <span className="sld-info-value">
                {lead?._id || lead?.id || "—"}
              </span>
            </div>
            <div className="sld-info-item">
              <span className="sld-info-label">Lead Status</span>
              <span className="sld-info-value">
                {lead?.status || studentData.status || "—"}
              </span>
            </div>
            <div className="sld-info-item">
              <span className="sld-info-label">Source</span>
              <span className="sld-info-value">{lead?.source || "—"}</span>
            </div>
            <div className="sld-info-item">
              <span className="sld-info-label">Review Remarks</span>
              <span className="sld-info-value">
                {lead?.reviewRemarks || studentData.reviewRemarks || "—"}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Student Profile & Family Overview */}
      <div className="sld-grid-2">
        <div className="sld-section-card">
          <h2 className="sld-section-title">Student Information</h2>
          <div className="sld-info-grid">
            <div className="sld-info-item">
              <span className="sld-info-label">Student ID</span>
              <span className="sld-info-value">
                {studentData.studentId || "—"}
              </span>
            </div>
            <div className="sld-info-item">
              <span className="sld-info-label">Date of Birth</span>
              <span className="sld-info-value">
                {formatDate(studentData.dateOfBirth || studentData.dob)}
              </span>
            </div>
            <div className="sld-info-item">
              <span className="sld-info-label">Gender</span>
              <span className="sld-info-value">
                {studentData.gender || "—"}
              </span>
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
                {[studentData.religion, studentData.community]
                  .filter(Boolean)
                  .join(" / ") || "—"}
              </span>
            </div>
            <div className="sld-info-item">
              <span className="sld-info-label">Caste / Mother Tongue</span>
              <span className="sld-info-value">
                {[studentData.caste, studentData.motherTongue]
                  .filter(Boolean)
                  .join(" / ") || "—"}
              </span>
            </div>
            <div className="sld-info-item">
              <span className="sld-info-label">Blood Group</span>
              <span className="sld-info-value">
                {studentData.bloodGroup || "—"}
              </span>
            </div>
          </div>
        </div>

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
                  ? `₹${Number(familyData.annualFamilyIncome).toLocaleString(
                      "en-IN"
                    )}`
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
                {[familyData?.district, familyData?.state]
                  .filter(Boolean)
                  .join(", ") || "—"}
              </span>
            </div>
            <div className="sld-info-item">
              <span className="sld-info-label">Pincode</span>
              <span className="sld-info-value">
                {familyData?.pincode || "—"}
              </span>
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
                <span className="sld-info-value">
                  {father.occupation || "—"}
                </span>
              </div>
              <div className="sld-info-item">
                <span className="sld-info-label">Education</span>
                <span className="sld-info-value">
                  {father.education || "—"}
                </span>
              </div>
            </div>
          </div>

          <div className="sld-parent-box">
            <h3 className="sld-parent-box-title">Mother Details</h3>
            <div className="sld-info-grid">
              <div className="sld-info-item">
                <span className="sld-info-label">Name</span>
                <span className="sld-info-value">
                  {mother.fullName || "—"}
                </span>
              </div>
              <div className="sld-info-item">
                <span className="sld-info-label">Mobile</span>
                <span className="sld-info-value">
                  {mother.mobileNumber || "—"}
                </span>
              </div>
              <div className="sld-info-item">
                <span className="sld-info-label">Occupation</span>
                <span className="sld-info-value">
                  {mother.occupation || "—"}
                </span>
              </div>
              <div className="sld-info-item">
                <span className="sld-info-label">Education</span>
                <span className="sld-info-value">
                  {mother.education || "—"}
                </span>
              </div>
            </div>
          </div>

          {(guardian.fullName || guardian.mobileNumber) && (
            <div className="sld-parent-box">
              <h3 className="sld-parent-box-title">Guardian Details</h3>
              <div className="sld-info-grid">
                <div className="sld-info-item">
                  <span className="sld-info-label">Name</span>
                  <span className="sld-info-value">
                    {guardian.fullName || "—"}
                  </span>
                </div>
                <div className="sld-info-item">
                  <span className="sld-info-label">Relation</span>
                  <span className="sld-info-value">
                    {guardian.relation || "—"}
                  </span>
                </div>
                <div className="sld-info-item">
                  <span className="sld-info-label">Mobile</span>
                  <span className="sld-info-value">
                    {guardian.mobileNumber || "—"}
                  </span>
                </div>
                <div className="sld-info-item">
                  <span className="sld-info-label">Occupation</span>
                  <span className="sld-info-value">
                    {guardian.occupation || "—"}
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Siblings */}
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

      {/* 10th & 12th Marks Tables */}
      {(marks10.length > 0 || marks12.length > 0) && (
        <div className="sfd-marks-grid">
          {marks10.length > 0 && (
            <div className="sfd-mark-card">
              <div className="sfd-mark-top">
                <h4 className="sfd-mark-title">10th Standard Marks</h4>
                <span className="sfd-mark-total">
                  Total: {studentData.total10 ?? "—"}
                  {studentData.percentage10 != null
                    ? ` (${studentData.percentage10}%)`
                    : ""}
                </span>
              </div>
              <table className="sfd-mark-table">
                <thead>
                  <tr>
                    <th style={{ textAlign: "left" }}>Subject</th>
                    <th style={{ textAlign: "right" }}>Marks</th>
                  </tr>
                </thead>
                <tbody>
                  {marks10.map((m, idx) => (
                    <tr key={idx}>
                      <td>{m.subject || m.subjectName || "—"}</td>
                      <td className="score">
                        {m.marks ?? m.marksObtained ?? "—"} /{" "}
                        {m.total ?? m.maximumMarks ?? 100}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {marks12.length > 0 && (
            <div className="sfd-mark-card">
              <div className="sfd-mark-top">
                <h4 className="sfd-mark-title">12th Standard Marks</h4>
                <span className="sfd-mark-total">
                  Total: {studentData.total12 ?? "—"}
                  {studentData.percentage12 != null
                    ? ` (${studentData.percentage12}%)`
                    : ""}
                </span>
              </div>
              <table className="sfd-mark-table">
                <thead>
                  <tr>
                    <th style={{ textAlign: "left" }}>Subject</th>
                    <th style={{ textAlign: "right" }}>Marks</th>
                  </tr>
                </thead>
                <tbody>
                  {marks12.map((m, idx) => (
                    <tr key={idx}>
                      <td>{m.subject || m.subjectName || "—"}</td>
                      <td className="score">
                        {m.marks ?? m.marksObtained ?? "—"} /{" "}
                        {m.total ?? m.maximumMarks ?? 100}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Academic & Education History */}
      {(academicSummaryEntries.length > 0 ||
        marksDetailsList.length > 0 ||
        validEducationHistory.length > 0) && (
        <div className="sld-section-card">
          <h2 className="sld-section-title">
            Academic &amp; Education History
          </h2>
          {academicSummaryEntries.length > 0 && (
            <div className="sld-info-grid" style={{ marginBottom: "14px" }}>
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
            <div className="sld-table-wrap" style={{ marginBottom: "14px" }}>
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
                      <td>
                        {edu.level || edu.qualification || edu.degree || "—"}
                      </td>
                      <td>
                        {edu.institution || edu.schoolName || edu.board || "—"}
                      </td>
                      <td>{edu.yearOfPassing || edu.year || "—"}</td>
                      <td>
                        {edu.percentage || edu.marks || edu.score || "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Interested Courses & Colleges */}
      <div className="sld-grid-2">
        <div className="sld-section-card">
          <h2 className="sld-section-title">Interested Courses</h2>
          {interestedCoursesList.length > 0 ? (
            <div className="sfd-chips">
              {interestedCoursesList.map((course, idx) => (
                <span
                  key={idx}
                  className={`sfd-chip ${idx === 0 ? "primary" : ""}`}
                >
                  {course}
                </span>
              ))}
            </div>
          ) : (
            <p className="sld-empty-note">No interested courses specified.</p>
          )}
        </div>

        <div className="sld-section-card">
          <h2 className="sld-section-title">Interested Colleges</h2>
          {interestedCollegesList.length > 0 ? (
            <div className="sfd-chips">
              {interestedCollegesList.map((college, idx) => (
                <span
                  key={idx}
                  className={`sfd-chip ${idx === 0 ? "primary" : ""}`}
                >
                  {college}
                </span>
              ))}
            </div>
          ) : (
            <p className="sld-empty-note">No interested colleges specified.</p>
          )}
        </div>
      </div>

      {/* Certificates */}
      {certificates.length > 0 && (
        <div className="sld-section-card">
          <h2 className="sld-section-title">
            Certificates ({certificates.length})
          </h2>
          <div className="sfd-certs-grid">
            {certificates.map((cert, idx) => (
              <div key={cert._id || cert.id || idx} className="sfd-cert-card">
                <div className="sfd-cert-thumb">CERTIFICATE</div>
                <div>
                  <h5 className="sfd-cert-name">
                    {cert.badge ? `${cert.badge} ` : ""}
                    {cert.title || cert.name || "Certificate"}
                  </h5>
                  {cert.subtitle && (
                    <p className="sfd-cert-sub">{cert.subtitle}</p>
                  )}
                  {cert.issuedBy && (
                    <p className="sfd-cert-meta">Issued by: {cert.issuedBy}</p>
                  )}
                  {cert.date && (
                    <p className="sfd-cert-meta">
                      Date: {formatDate(cert.date)}
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* DOCUMENTS (VIEW-ONLY DESKTOP GRID) */}
      <div className="sld-section-card">
        <div className="sld-docs-header">
          <div>
            <h2 className="sld-section-title" style={{ marginBottom: 2 }}>
              Documents ({uploadedDocsCount} / {documentSlots.length} Uploaded)
            </h2>
            <p className="sld-student-meta">
              View-only mode — downloads and saving are disabled for uploaded student documents.
            </p>
          </div>
        </div>

        {loadingDocs ? (
          <p className="sld-empty-note">Loading documents...</p>
        ) : (
          <div className="sld-docs-grid">
            {documentSlots.map((slot) => {
              const doc = slot.doc;
              const isViewing = docActionKey === `view_${doc?.id || slot.key}`;

              return (
                <div key={slot.key} className="sld-doc-card">
                  <div className="sld-doc-top">
                    <div>
                      <p className="sld-doc-title">{slot.title}</p>
                      <p className="sld-doc-sub">
                        {doc?.originalFileName || doc?.fileName || slot.sub}
                      </p>
                    </div>
                    <span
                      className={`sld-doc-badge ${doc ? "uploaded" : "pending"}`}
                    >
                      {doc ? "Uploaded" : "Pending"}
                    </span>
                  </div>

                  {doc?.createdAt && (
                    <p className="sld-doc-meta">
                      Uploaded: {formatDate(doc.createdAt)}
                      {doc.originalFormat
                        ? ` • ${String(doc.originalFormat).toUpperCase()}`
                        : ""}
                    </p>
                  )}

                  {doc ? (
                    <div className="sld-doc-actions">
                      <button
                        type="button"
                        className="sld-doc-btn"
                        disabled={isViewing}
                        onClick={() => handlePreviewDoc(slot)}
                      >
                        {isViewing ? "Opening..." : "View Document"}
                      </button>
                    </div>
                  ) : (
                    <p className="sld-doc-meta">Not uploaded yet</p>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Protected View-Only Preview Modal */}
      {previewDoc && (
        <div
          className="sld-preview-backdrop sld-no-capture"
          onClick={closePreview}
          onContextMenu={(e) => e.preventDefault()}
          onDragStart={(e) => e.preventDefault()}
        >
          <div
            className="sld-preview-modal"
            onClick={(e) => e.stopPropagation()}
            onContextMenu={(e) => e.preventDefault()}
          >
            <div className="sld-preview-head">
              <div>
                <h3 className="sld-preview-title">
                  {previewDoc.title} (View Only)
                </h3>
                <p className="sld-doc-sub">{previewDoc.fileName}</p>
              </div>
              <button
                type="button"
                className="sld-preview-close"
                onClick={closePreview}
              >
                ✕
              </button>
            </div>

            <div
              className={`sld-preview-body sld-protected-surface ${
                isScreenBlurred ? "sld-blurred" : ""
              }`}
              onContextMenu={(e) => e.preventDefault()}
              onDragStart={(e) => e.preventDefault()}
            >
              {previewDoc.isImage && previewDoc.url ? (
                <img
                  src={previewDoc.url}
                  alt={previewDoc.title}
                  className="sld-preview-img"
                  draggable={false}
                  onContextMenu={(e) => e.preventDefault()}
                />
              ) : previewDoc.url ? (
                <iframe
                  src={pdfViewerUrl}
                  title={previewDoc.title}
                  className="sld-preview-iframe"
                />
              ) : (
                <div className="sld-preview-fallback">
                  <p className="sld-info-value">{previewDoc.fileName}</p>
                  <p className="sld-doc-sub">Preview is unavailable.</p>
                </div>
              )}

              <div className="sld-watermark-overlay" aria-hidden="true">
                {Array.from({ length: 12 }).map((_, i) => (
                  <span key={i} className="sld-watermark-text">
                    {watermarkText}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}