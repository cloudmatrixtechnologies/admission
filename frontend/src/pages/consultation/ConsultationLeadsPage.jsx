import React, { useEffect, useState } from "react";
import "./ConsultationLeadsPage.css";
import StudentFullDetailsPage from "./StudentFullDetailsPage";
import RejectedReRequestPage from "./RejectedReRequestPage";
import {
  CONSULTATION_LEADS_EVENT,
  MANAGER_ASSIGN_STORAGE_KEY,
  loadConsultationLeads,
  saveConsultationLeads,
} from "./consultationLeadsStore";

const API_BASE = (
  import.meta.env.VITE_API_URL || "http://localhost:8000/api"
).replace(/\/+$/, "");
const LEADS_API_URL = `${API_BASE}/leads`;

const INITIAL_LEADS_DATA = [
  {
    id: 1,
    leadId: null,
    studentId: "STU-2026-0142",
    initials: "AK",
    name: "Arun Kumar",
    applicationDate: "16 Oct 2026",
    mobile: "98765 43210",
    email: "arunkumar2005@gmail.com",
    dob: "16-07-2005",
    gender: "Male",
    interestedCoursePrimary: "B.E. Computer Science",
    allInterestedCourses: ["B.E. Computer Science"],
    interestedCollege: "ABC Engineering College",
    allInterestedColleges: ["ABC Engineering College"],
    total10: "452 / 500",
    percentage10: "90.4",
    total12: "556 / 600",
    percentage12: "92.7",
    status: "Pending",
    backendStatus: "under_review",
    reRequested: false,
    marks10: [
      { subject: "Tamil", marks: 88, total: 100 },
      { subject: "English", marks: 92, total: 100 },
      { subject: "Mathematics", marks: 95, total: 100 },
      { subject: "Science", marks: 90, total: 100 },
      { subject: "Social Science", marks: 87, total: 100 },
    ],
    marks12: [
      { subject: "Tamil", marks: 92, total: 100 },
      { subject: "English", marks: 89, total: 100 },
      { subject: "Physics", marks: 95, total: 100 },
      { subject: "Chemistry", marks: 94, total: 100 },
      { subject: "Mathematics", marks: 96, total: 100 },
      { subject: "Computer Science", marks: 90, total: 100 },
    ],
    certificates: [
      {
        title: "Sports Certificate",
        subtitle: "District Level - Football",
        issuedBy: "Salem District Association",
        date: "12 Jan 2024",
        badge: "🏆",
      },
      {
        title: "NSS Certificate",
        subtitle: "National Service Scheme",
        issuedBy: "Anna University",
        date: "08 Mar 2024",
        badge: "🏅",
      },
    ],
  },
  {
    id: 2,
    leadId: null,
    studentId: "STU-2026-0158",
    initials: "VR",
    name: "Vignesh R",
    applicationDate: "15 Oct 2026",
    mobile: "98422 11223",
    email: "vigneshr2005@gmail.com",
    dob: "22-04-2005",
    gender: "Male",
    interestedCoursePrimary: "B.E. ECE, B.E. CSE",
    allInterestedCourses: ["B.E. ECE", "B.E. CSE"],
    interestedCollege: "XYZ Engineering College",
    allInterestedColleges: ["XYZ Engineering College"],
    total10: "430 / 500",
    percentage10: "86.0",
    total12: "510 / 600",
    percentage12: "85.0",
    status: "Pending",
    backendStatus: "under_review",
    reRequested: false,
    marks10: [
      { subject: "Tamil", marks: 85, total: 100 },
      { subject: "English", marks: 86, total: 100 },
      { subject: "Mathematics", marks: 90, total: 100 },
      { subject: "Science", marks: 85, total: 100 },
      { subject: "Social Science", marks: 84, total: 100 },
    ],
    marks12: [
      { subject: "Tamil", marks: 85, total: 100 },
      { subject: "English", marks: 82, total: 100 },
      { subject: "Physics", marks: 86, total: 100 },
      { subject: "Chemistry", marks: 84, total: 100 },
      { subject: "Mathematics", marks: 88, total: 100 },
      { subject: "Computer Science", marks: 85, total: 100 },
    ],
    certificates: [],
  },
  {
    id: 3,
    leadId: null,
    studentId: "STU-2026-0167",
    initials: "KM",
    name: "Kavya M",
    applicationDate: "14 Oct 2026",
    mobile: "97890 55443",
    email: "kavyam2005@gmail.com",
    dob: "11-11-2005",
    gender: "Female",
    interestedCoursePrimary: "B.E. Mechanical",
    allInterestedCourses: ["B.E. Mechanical"],
    interestedCollege: "LMN Engineering College",
    allInterestedColleges: ["LMN Engineering College"],
    total10: "398 / 500",
    percentage10: "79.6",
    total12: "462 / 600",
    percentage12: "77.0",
    status: "Pending",
    backendStatus: "under_review",
    reRequested: false,
    marks10: [
      { subject: "Tamil", marks: 80, total: 100 },
      { subject: "English", marks: 78, total: 100 },
      { subject: "Mathematics", marks: 82, total: 100 },
      { subject: "Science", marks: 79, total: 100 },
      { subject: "Social Science", marks: 79, total: 100 },
    ],
    marks12: [
      { subject: "Tamil", marks: 78, total: 100 },
      { subject: "English", marks: 76, total: 100 },
      { subject: "Physics", marks: 77, total: 100 },
      { subject: "Chemistry", marks: 75, total: 100 },
      { subject: "Mathematics", marks: 80, total: 100 },
      { subject: "Computer Science", marks: 76, total: 100 },
    ],
    certificates: [],
  },
  {
    id: 4,
    leadId: null,
    studentId: "STU-2026-0184",
    initials: "DS",
    name: "Divya S",
    applicationDate: "14 Oct 2026",
    mobile: "95678 12345",
    email: "divyas@gmail.com",
    dob: "05-03-2005",
    gender: "Female",
    interestedCoursePrimary: "B.E. Computer Science, B.E. IT",
    allInterestedCourses: ["B.E. Computer Science", "B.E. IT"],
    interestedCollege: "ABC Engineering College",
    allInterestedColleges: ["ABC Engineering College"],
    total10: "468 / 500",
    percentage10: "93.6",
    total12: "572 / 600",
    percentage12: "95.3",
    status: "Pending",
    backendStatus: "under_review",
    reRequested: false,
    marks10: [
      { subject: "Tamil", marks: 93, total: 100 },
      { subject: "English", marks: 94, total: 100 },
      { subject: "Mathematics", marks: 96, total: 100 },
      { subject: "Science", marks: 93, total: 100 },
      { subject: "Social Science", marks: 92, total: 100 },
    ],
    marks12: [
      { subject: "Tamil", marks: 95, total: 100 },
      { subject: "English", marks: 94, total: 100 },
      { subject: "Physics", marks: 96, total: 100 },
      { subject: "Chemistry", marks: 95, total: 100 },
      { subject: "Mathematics", marks: 97, total: 100 },
      { subject: "Computer Science", marks: 95, total: 100 },
    ],
    certificates: [],
  },
];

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

function toArray(val) {
  if (Array.isArray(val)) return val.filter(Boolean);
  if (typeof val === "string" && val.trim()) {
    return val
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
  }
  return [];
}

function mapBackendStatusToLabel(status) {
  if (status === "accepted" || status === "converted") return "Admitted";
  if (status === "rejected") return "Rejected";
  return "Pending";
}

// Backend leadModel / leadService populated object -> Frontend row format
function mapBackendLeadToRow(lead, index) {
  const student = lead.student || null;
  const colleges = Array.isArray(lead.interestedColleges)
    ? lead.interestedColleges
        .map((c) => (typeof c === "string" ? c : c?.collegeName))
        .filter(Boolean)
    : [];
  const courses = Array.isArray(lead.interestedCourses)
    ? lead.interestedCourses
        .map((c) =>
          typeof c === "string" ? c : c?.courseName || c?.name || c?.title
        )
        .filter(Boolean)
    : [];

  const studentName = student?.fullName || "Hidden until Accepted";
  const studentId = student?.studentId || lead._id || `LEAD-${index + 1}`;
  const createdDate = lead.createdAt
    ? new Date(lead.createdAt).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
    : "-";

  return {
    id: index + 1,
    leadId: lead._id,
    studentId,
    initials: getInitials(studentName),
    name: studentName,
    applicationDate: createdDate,
    mobile: student?.studentMobile || "Masked",
    email: student?.email || "Masked",
    dob: "-",
    gender: "-",
    interestedCoursePrimary: courses.join(", ") || "Not Specified",
    allInterestedCourses: courses,
    interestedCollege: colleges.join(", ") || "Not Specified",
    allInterestedColleges: colleges,
    total10: "-",
    percentage10: "-",
    total12: "-",
    percentage12: "-",
    status: mapBackendStatusToLabel(lead.status),
    backendStatus: lead.status,
    reRequested: lead.status === "re_requested",
    reviewRemarks: lead.reviewRemarks || "",
    marks10: [],
    marks12: [],
    certificates: [],
  };
}

function buildCombinedLeads() {
  const map = new Map();

  INITIAL_LEADS_DATA.forEach((item) => {
    map.set(item.studentId, { ...item });
  });

  // Merge leads from consultation store
  const cLeads = loadConsultationLeads();
  if (Array.isArray(cLeads)) {
    cLeads.forEach((cItem, idx) => {
      const sid = cItem.studentId || cItem.id;
      if (!sid) return;
      const existing = map.get(sid);

      const courses = toArray(
        cItem.allInterestedCourses || cItem.interestedCoursePrimary || cItem.stream
      );
      const colleges = toArray(
        cItem.allInterestedColleges ||
          cItem.interestedCollege ||
          (cItem.recommendedCollege && cItem.recommendedCollege !== "-"
            ? cItem.recommendedCollege
            : "") ||
          cItem.college
      );

      map.set(sid, {
        ...(existing || {
          id: idx + 100,
          leadId: cItem.leadId || null,
          studentId: sid,
          initials: getInitials(cItem.name),
          name: cItem.name || "Student",
          applicationDate: cItem.applicationDate || "17 Dec 2026",
          mobile: cItem.mobile || "98765 00000",
          email: cItem.email || "student@admizan.edu",
          dob: cItem.dob || "15-06-2005",
          gender: cItem.gender || "Not Specified",
          total10: "440 / 500",
          percentage10: "88.0",
          total12: "530 / 600",
          percentage12: "88.3",
          reRequested: false,
          marks10: INITIAL_LEADS_DATA[0].marks10,
          marks12: INITIAL_LEADS_DATA[0].marks12,
          certificates: [],
        }),
        name: cItem.name || existing?.name || "Student",
        initials: getInitials(cItem.name || existing?.name),
        interestedCoursePrimary:
          courses.join(", ") || existing?.interestedCoursePrimary || "B.E. Computer Science",
        allInterestedCourses:
          courses.length > 0
            ? courses
            : existing?.allInterestedCourses || ["B.E. Computer Science"],
        interestedCollege:
          colleges.join(", ") || existing?.interestedCollege || "Not Specified",
        allInterestedColleges:
          colleges.length > 0 ? colleges : existing?.allInterestedColleges || [],
        status: cItem.status || existing?.status || "Pending",
      });
    });
  }

  // Merge leads shared/assigned by Manager Admin
  try {
    const rawM = localStorage.getItem(MANAGER_ASSIGN_STORAGE_KEY);
    if (rawM) {
      const mLeads = JSON.parse(rawM);
      if (Array.isArray(mLeads)) {
        mLeads.forEach((mItem, idx) => {
          const isSharedToConsultation =
            Boolean(mItem?.assignedConsultationAdmin) ||
            Boolean(
              mItem?.consultationAdmin && mItem.consultationAdmin !== "Unassigned"
            );
          if (!isSharedToConsultation) return;

          const sid = mItem.studentId || mItem.id;
          if (!sid) return;
          const existing = map.get(sid);

          const courses = toArray(
            mItem.allInterestedCourses ||
              mItem.interestedCoursePrimary ||
              mItem.course ||
              mItem.stream
          );
          const colleges = toArray(
            mItem.allInterestedColleges ||
              mItem.interestedCollege ||
              mItem.college ||
              mItem.recommendedCollege
          );

          const tenthPct =
            mItem.percentage10 ||
            (mItem.tenth != null ? String(mItem.tenth) : existing?.percentage10 || "88.0");
          const twelfthPct =
            mItem.percentage12 ||
            (mItem.twelfth != null ? String(mItem.twelfth) : existing?.percentage12 || "88.3");

          map.set(sid, {
            ...(existing || {
              id: idx + 200,
              leadId: mItem.leadId || null,
              studentId: sid,
              initials: getInitials(mItem.name),
              name: mItem.name || "Student",
              applicationDate: mItem.applicationDate || "17 Dec 2026",
              mobile: mItem.mobile || mItem.phone || "98765 00000",
              email: mItem.email || "student@admizan.edu",
              dob: mItem.dob || "15-06-2005",
              gender: mItem.gender || "Not Specified",
              total10: mItem.total10 || "440 / 500",
              total12: mItem.total12 || "530 / 600",
              reRequested: false,
              marks10:
                Array.isArray(mItem.marks10) && mItem.marks10.length > 0
                  ? mItem.marks10
                  : INITIAL_LEADS_DATA[0].marks10,
              marks12:
                Array.isArray(mItem.marks12) && mItem.marks12.length > 0
                  ? mItem.marks12
                  : INITIAL_LEADS_DATA[0].marks12,
              certificates: Array.isArray(mItem.certificates) ? mItem.certificates : [],
            }),
            name: mItem.name || existing?.name || "Student",
            initials: getInitials(mItem.name || existing?.name),
            mobile: mItem.mobile || mItem.phone || existing?.mobile || "98765 00000",
            email: mItem.email || existing?.email || "student@admizan.edu",
            dob: mItem.dob || existing?.dob || "15-06-2005",
            gender: mItem.gender || existing?.gender || "Not Specified",
            percentage10: tenthPct,
            percentage12: twelfthPct,
            interestedCoursePrimary:
              courses.join(", ") || existing?.interestedCoursePrimary || "B.E. Computer Science",
            allInterestedCourses:
              courses.length > 0
                ? courses
                : existing?.allInterestedCourses || ["B.E. Computer Science"],
            interestedCollege:
              colleges.join(", ") || existing?.interestedCollege || "Not Specified",
            allInterestedColleges:
              colleges.length > 0 ? colleges : existing?.allInterestedColleges || [],
            status: existing?.status || "Pending",
          });
        });
      }
    }
  } catch {
    // Ignore storage error
  }

  return Array.from(map.values()).map((item, index) => ({
    ...item,
    id: index + 1,
  }));
}

export default function ConsultationLeadsPage() {
  const [leads, setLeads] = useState(buildCombinedLeads);
  const [isBackendConnected, setIsBackendConnected] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [previewStudent, setPreviewStudent] = useState(null);
  const [acceptedStudentPage, setAcceptedStudentPage] = useState(null);
  const [openReRequestPage, setOpenReRequestPage] = useState(false);

  // Backend sync: database-la data irundhaa dummy data automatic-aa replace aagum
 useEffect(() => {
    let isMounted = true;

    const fetchBackendLeads = async () => {
      try {
        const res = await fetch(LEADS_API_URL, {
          method: "GET",
          credentials: "include",
        });

        if (!res.ok) return;

        const result = await res.json();
        if (!isMounted || !result?.success) return;

        const backendLeads = Array.isArray(result?.data?.leads)
          ? result.data.leads
          : Array.isArray(result?.leads)
            ? result.leads
            : Array.isArray(result?.data)
              ? result.data
              : [];

        if (backendLeads.length === 0) {
          // Database-la assigned leads illaatti dummy data-ku badhila empty table kaattanum-na:
          // setLeads([]);
          // setIsBackendConnected(true);
          return;
        }

        const mapped = backendLeads.map(mapBackendLeadToRow);
        setLeads(mapped);
        setIsBackendConnected(true);
      } catch {
        // Backend offline-aa irundhaa local dummy data continue aagum
      }
    };

    fetchBackendLeads();

    return () => {
      isMounted = false;
    };
  }, []);
  
  useEffect(() => {
    if (isBackendConnected) return;
    const sync = () => setLeads(buildCombinedLeads());
    sync();
    window.addEventListener("storage", sync);
    window.addEventListener(CONSULTATION_LEADS_EVENT, sync);
    return () => {
      window.removeEventListener("storage", sync);
      window.removeEventListener(CONSULTATION_LEADS_EVENT, sync);
    };
  }, [isBackendConnected]);

  const persistUpdatedLeads = (nextList) => {
    setLeads(nextList);
    if (isBackendConnected) return;
    saveConsultationLeads(
      nextList.map((row) => ({
        id: row.studentId,
        studentId: row.studentId,
        name: row.name,
        mobile: row.mobile,
        email: row.email,
        dob: row.dob,
        gender: row.gender,
        stream: row.interestedCoursePrimary,
        interestedCoursePrimary: row.interestedCoursePrimary,
        allInterestedCourses: row.allInterestedCourses,
        college: row.interestedCollege,
        interestedCollege: row.interestedCollege,
        allInterestedColleges: row.allInterestedColleges,
        recommendedCollege: row.interestedCollege,
        status: row.status,
      }))
    );
  };

  const callBackendReview = async (leadId, decision, remarks = "") => {
    if (!isBackendConnected || !leadId) return;
    try {
      await fetch(`${LEADS_API_URL}/${leadId}/review`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ decision, remarks }),
      });
    } catch {
      // Keep UI responsive
    }
  };

  const handleAcceptApplication = async (student) => {
    await callBackendReview(student.leadId, "accepted", "Accepted by consultation");
    const updatedStudent = {
      ...student,
      status: "Admitted",
      backendStatus: "accepted",
      reRequested: false,
    };
    const nextList = leads.map((item) =>
      item.studentId === student.studentId ? updatedStudent : item
    );
    persistUpdatedLeads(nextList);
    setPreviewStudent(null);
    setOpenReRequestPage(false);
    setAcceptedStudentPage(updatedStudent);
  };

  const handleRejectApplication = async (student) => {
    await callBackendReview(student.leadId, "rejected", "Rejected by consultation");
    const nextList = leads.map((item) =>
      item.studentId === student.studentId
        ? { ...item, status: "Rejected", backendStatus: "rejected" }
        : item
    );
    persistUpdatedLeads(nextList);
    setPreviewStudent(null);
    setAcceptedStudentPage(null);
  };

  const handleReRequestStudent = async (studentId) => {
    const target = leads.find((item) => item.studentId === studentId);
    if (target) {
      await callBackendReview(
        target.leadId,
        "re_requested",
        "Re-requested by consultation"
      );
    }
    const nextList = leads.map((item) =>
      item.studentId === studentId
        ? {
            ...item,
            reRequested: !item.reRequested,
            backendStatus: !item.reRequested ? "re_requested" : item.backendStatus,
          }
        : item
    );
    persistUpdatedLeads(nextList);
  };

  const admittedLeads = leads.filter((item) => item.status === "Admitted");
  const rejectedLeads = leads.filter((item) => item.status === "Rejected");

  if (acceptedStudentPage) {
    return (
      <StudentFullDetailsPage
        student={acceptedStudentPage}
        admittedLeads={admittedLeads}
        onBack={() => setAcceptedStudentPage(null)}
        onSelectStudent={(st) => setAcceptedStudentPage(st)}
      />
    );
  }

  if (openReRequestPage) {
    return (
      <RejectedReRequestPage
        rejectedLeads={rejectedLeads}
        onBackToLeads={() => setOpenReRequestPage(false)}
        onReRequestStudent={handleReRequestStudent}
        onViewStudent={(st) => setPreviewStudent(st)}
      />
    );
  }

  const filteredLeads = leads.filter((item) => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return true;
    return (
      item.studentId.toLowerCase().includes(q) ||
      item.name.toLowerCase().includes(q) ||
      item.interestedCoursePrimary.toLowerCase().includes(q) ||
      (item.interestedCollege || "").toLowerCase().includes(q)
    );
  });

  return (
    <div className="clp-container">
      <div className="clp-header-row">
        <div>
          <h1 className="clp-title">Leads</h1>
          <p className="clp-subtitle">Manage and review student applications</p>
        </div>

        <div className="clp-header-actions">
          <button
            type="button"
            onClick={() => setOpenReRequestPage(true)}
            className="clp-rerequest-btn"
          >
            Re-request ({rejectedLeads.length}) →
          </button>

          <div className="clp-search-box">
            <svg
              className="clp-search-icon"
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <circle cx="11" cy="11" r="8" />
              <path d="m21 21-4.3-4.3" />
            </svg>
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by Student ID..."
              className="clp-search-input"
            />
          </div>
        </div>
      </div>

      <div className="clp-table-card">
        <div className="clp-table-scroll">
          <table className="clp-table">
            <thead>
              <tr>
                <th className="first">#</th>
                <th>Student ID</th>
                <th>10th Marks</th>
                <th>12th Marks</th>
                <th>Interested Courses</th>
                <th>Status</th>
                <th className="right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredLeads.map((row, idx) => (
                <tr key={row.studentId}>
                  <td className="first">{idx + 1}</td>
                  <td className="id-cell">
                    <div>{row.studentId}</div>
                    <div className="clp-marks-sub">{row.name}</div>
                  </td>
                  <td>
                    <div className="clp-marks-main">{row.total10}</div>
                    <div className="clp-marks-sub">({row.percentage10}%)</div>
                  </td>
                  <td>
                    <div className="clp-marks-main">{row.total12}</div>
                    <div className="clp-marks-sub">({row.percentage12}%)</div>
                  </td>
                  <td className="clp-course-cell">
                    <div>{row.interestedCoursePrimary}</div>
                    <div className="clp-shared-college">
                      College: {row.interestedCollege || "Not Specified"}
                    </div>
                  </td>
                  <td>
                    <span
                      className={`clp-status-chip ${
                        row.status === "Admitted"
                          ? "admitted"
                          : row.status === "Rejected"
                          ? "rejected"
                          : "pending"
                      }`}
                    >
                      {row.status}
                    </span>
                  </td>
                  <td className="right">
                    <button
                      type="button"
                      onClick={() => setPreviewStudent(row)}
                      className="clp-btn-view"
                    >
                      View
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {previewStudent && (
        <div className="clp-modal-overlay" onClick={() => setPreviewStudent(null)}>
          <div className="clp-modal-panel" onClick={(e) => e.stopPropagation()}>
            <div className="clp-modal-top">
              <div className="clp-modal-top-left">
                <div className="clp-modal-avatar">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="2.2">
                    <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
                    <circle cx="12" cy="7" r="4" />
                  </svg>
                </div>
                <h3 className="clp-modal-title">Student Details</h3>
              </div>
              <button
                type="button"
                onClick={() => setPreviewStudent(null)}
                className="clp-modal-x"
              >
                ✕
              </button>
            </div>

            <div className="clp-modal-body">
              <div className="clp-summary-grid">
                <div>
                  <p className="clp-mini-label">STUDENT ID &amp; NAME</p>
                  <p className="clp-mini-id">
                    {previewStudent.studentId} • {previewStudent.name}
                  </p>
                </div>
                <div>
                  <p className="clp-mini-label">INTERESTED COURSES</p>
                  <p className="clp-mini-course">{previewStudent.interestedCoursePrimary}</p>
                </div>
                <div>
                  <p className="clp-mini-label">INTERESTED COLLEGE</p>
                  <p className="clp-mini-course">
                    {previewStudent.interestedCollege || "Not Specified"}
                  </p>
                </div>
                <div>
                  <p className="clp-mini-label">CONTACT &amp; PROFILE</p>
                  <p className="clp-mini-subtext">
                    {previewStudent.mobile} • {previewStudent.email}
                  </p>
                </div>
              </div>

              <div className="clp-marks-grid">
                <div className="clp-marks-card">
                  <div className="clp-marks-card-head">10th Standard Marks</div>
                  <table className="clp-sub-table">
                    <thead>
                      <tr>
                        <th>Subject</th>
                        <th style={{ textAlign: "right" }}>Marks / Total</th>
                      </tr>
                    </thead>
                    <tbody>
                      {previewStudent.marks10.map((m, idx) => (
                        <tr key={idx}>
                          <td>{m.subject}</td>
                          <td style={{ textAlign: "right", fontWeight: 700 }}>
                            {m.marks} / {m.total}
                          </td>
                        </tr>
                      ))}
                      <tr className="clp-sub-total-row">
                        <td>Total: {previewStudent.total10}</td>
                        <td style={{ textAlign: "right", color: "#059669" }}>
                          Percentage: {previewStudent.percentage10}%
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                <div className="clp-marks-card">
                  <div className="clp-marks-card-head">12th Standard Marks</div>
                  <table className="clp-sub-table">
                    <thead>
                      <tr>
                        <th>Subject</th>
                        <th style={{ textAlign: "right" }}>Marks / Total</th>
                      </tr>
                    </thead>
                    <tbody>
                      {previewStudent.marks12.map((m, idx) => (
                        <tr key={idx}>
                          <td>{m.subject}</td>
                          <td style={{ textAlign: "right", fontWeight: 700 }}>
                            {m.marks} / {m.total}
                          </td>
                        </tr>
                      ))}
                      <tr className="clp-sub-total-row">
                        <td>Total: {previewStudent.total12}</td>
                        <td style={{ textAlign: "right", color: "#059669" }}>
                          Percentage: {previewStudent.percentage12}%
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="clp-modal-footer">
                <button
                  type="button"
                  onClick={() => setPreviewStudent(null)}
                  className="clp-btn-close"
                >
                  ✕ Close
                </button>

                <div className="clp-decision-group">
                  <button
                    type="button"
                    onClick={() => handleRejectApplication(previewStudent)}
                    className="clp-btn-reject"
                  >
                    ✕ Reject Application
                  </button>

                  <button
                    type="button"
                    onClick={() => handleAcceptApplication(previewStudent)}
                    className="clp-btn-accept"
                  >
                    ✓ Accept Application
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}