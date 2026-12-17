import React, { useState, useRef, useEffect, useMemo } from "react";
import "./AllLeads.css";
import StudentLeadDetailsPage from "./StudentLeadDetailsPage";
import { managerAdminApi } from "../../services/managerAdminApi";

// Backend API connect aanadhum indha toggle-ai false-aaga maathavum
const USE_DUMMY_API = true;

const DUMMY_ALL_LEADS = [
  {
    _id: "67501a000000000000000001",
    id: "AP-1001",
    studentId: "ADM-2026-AP1001",
    fullName: "Arun Kumar",
    email: "arun.kumar@example.com",
    parentRelationship: "father",
    dateOfBirth: "2008-05-14T00:00:00.000Z",
    gender: "male",
    religion: "Hindu",
    community: "BC",
    student: { name: "Arun Kumar", tenth: 85, twelfth: 88 },
    interestedCollege: { name: "AVS Engineering College" },
    interestedCourses: [{ name: "B.E. CSE" }],
    academic: {
      board: "state",
      currentEducationLevel: "12th",
      courseName: "B.E. CSE",
      courseDuration: "4 years",
      streamOrGroup: "Maths Computer Science",
      higherEducationPath: "engineering",
      marksDetails: [
        { subjectName: "Mathematics", marksObtained: 92, maximumMarks: 100, percentage: 92 },
        { subjectName: "Physics", marksObtained: 86, maximumMarks: 100, percentage: 86 },
        { subjectName: "Chemistry", marksObtained: 86, maximumMarks: 100, percentage: 86 },
      ],
    },
    educationHistory: [
      {
        _id: "edu-1001-1",
        educationLevel: "school",
        schoolClass: "12th",
        status: "completed",
        qualificationName: "Higher Secondary (12th)",
        courseName: "Maths Computer Science",
        boardOrUniversity: "Tamil Nadu State Board",
        institutionName: "Sri Vidya Mandir Hr Sec School",
        totalMarksObtained: 528,
        maximumTotalMarks: 600,
        hasCurrentArrear: false,
        currentArrearCount: 0,
      },
    ],
    family: {
      father: {
        fullName: "Murugan K",
        mobileNumber: "9876540001",
        occupation: "Agriculture",
        annualIncome: 350000,
        education: "HSC",
      },
      mother: {
        fullName: "Lakshmi M",
        mobileNumber: "9876540002",
        occupation: "Homemaker",
        annualIncome: 0,
        education: "SSLC",
      },
      annualFamilyIncome: 350000,
      totalFamilyMembers: 4,
      residentialAddress: "14 Gandhi Road, Fairlands",
      district: "Salem",
      state: "Tamil Nadu",
      pincode: "636016",
    },
    status: "new",
    createdAt: "2026-11-24T10:00:00.000Z",
  },
  {
    _id: "67501a000000000000000002",
    id: "AP-1002",
    studentId: "ADM-2026-AP1002",
    fullName: "Priya S",
    email: "priya.s@example.com",
    parentRelationship: "father",
    dateOfBirth: "2008-08-21T00:00:00.000Z",
    gender: "female",
    religion: "Hindu",
    community: "MBC",
    student: { name: "Priya S", tenth: 78, twelfth: 82 },
    interestedCollege: { name: "KSR Engineering College" },
    interestedCourses: [{ name: "B.Sc. CS" }],
    academic: {
      board: "state",
      currentEducationLevel: "12th",
      courseName: "B.Sc. CS",
      courseDuration: "3 years",
      streamOrGroup: "Computer Science",
      higherEducationPath: "arts_and_science",
    },
    educationHistory: [],
    family: {
      father: {
        fullName: "Sundaram S",
        mobileNumber: "9876540003",
        occupation: "Business",
        annualIncome: 450000,
        education: "B.Com",
      },
      mother: {
        fullName: "Kavitha S",
        mobileNumber: "9876540004",
        occupation: "Teacher",
        annualIncome: 300000,
        education: "M.A., B.Ed",
      },
      annualFamilyIncome: 750000,
      totalFamilyMembers: 4,
      residentialAddress: "22 Anna Salai, Tiruchengode",
      district: "Namakkal",
      state: "Tamil Nadu",
      pincode: "637211",
    },
    status: "accepted",
    createdAt: "2026-11-22T10:00:00.000Z",
  },
  {
    _id: "67501a000000000000000003",
    id: "AP-1003",
    student: { name: "Vignesh R", tenth: 92, twelfth: 90 },
    interestedCollege: { name: "AVS Engineering College" },
    interestedCourses: [{ name: "B.E. AI & DS" }],
    status: "rejected",
    createdAt: "2026-11-20T10:00:00.000Z",
  },
  {
    _id: "67501a000000000000000004",
    id: "AP-1004",
    student: { name: "Kavya M", tenth: 88, twelfth: 91 },
    interestedCollege: { name: "KSR Engineering College" },
    interestedCourses: [{ name: "B.E. CSE" }],
    status: "under_review",
    createdAt: "2026-11-25T10:00:00.000Z",
  },
  {
    _id: "67501a000000000000000005",
    id: "AP-1005",
    student: { name: "Dinesh K", tenth: 80, twelfth: 84 },
    interestedCollege: { name: "AVS Engineering College" },
    interestedCourses: [{ name: "B.Sc. CS" }],
    status: "follow_up",
    createdAt: "2026-11-19T10:00:00.000Z",
  },
  {
    _id: "67501a000000000000000006",
    id: "AP-1006",
    student: { name: "Divya S", tenth: 86, twelfth: 89 },
    interestedCollege: { name: "KSR Engineering College" },
    interestedCourses: [{ name: "B.E. AI & DS" }],
    status: "converted",
    createdAt: "2026-11-26T10:00:00.000Z",
  },
];

function normalizeLead(lead) {
  const student =
    typeof lead.student === "object" && lead.student !== null ? lead.student : {};
  const college =
    typeof lead.interestedCollege === "object" && lead.interestedCollege !== null
      ? lead.interestedCollege
      : {};
  const courses = Array.isArray(lead.interestedCourses) ? lead.interestedCourses : [];

  const tenthRaw = student.tenth ?? student.tenthPercentage ?? lead.tenthPercentage ?? lead.tenth;
  const twelfthRaw = student.twelfth ?? student.twelfthPercentage ?? lead.twelfthPercentage ?? lead.twelfth;

  const formatPct = (val) => {
    if (val === undefined || val === null || val === "") return "N/A";
    const str = String(val);
    return str.endsWith("%") ? str : `${str}%`;
  };

  const resolvedName = student.name || lead.fullName || lead.name || "N/A";
  const resolvedCollege =
    college.name ||
    college.collegeName ||
    (typeof lead.interestedCollege === "string" ? lead.interestedCollege : "") ||
    lead.selectedCollege ||
    lead.college ||
    "N/A";
  const resolvedCourse =
    courses
      .map((c) => (typeof c === "object" ? c.name || c.courseName : c))
      .filter(Boolean)
      .join(", ") ||
    lead.selectedCourse ||
    lead.course ||
    "N/A";

  const fullStudentRecord = {
    id: lead._id || lead.id,
    _id: lead._id || lead.id,
    studentId: lead.studentId || student.studentId || lead.id || lead._id,
    fullName: resolvedName,
    email: lead.email || student.email || "",
    parentRelationship: lead.parentRelationship || student.parentRelationship || "",
    dateOfBirth: lead.dateOfBirth || student.dateOfBirth || "",
    gender: lead.gender || student.gender || "",
    religion: lead.religion || student.religion || "",
    community: lead.community || student.community || "",
    selectedCollege: resolvedCollege,
    selectedCourse: resolvedCourse,
    academic: lead.academic || student.academic || { courseName: resolvedCourse },
    educationHistory: Array.isArray(lead.educationHistory)
      ? lead.educationHistory
      : Array.isArray(student.educationHistory)
      ? student.educationHistory
      : [],
    family: lead.family || student.family || null,
    status: lead.status || "new",
    createdAt: lead.createdAt,
  };

  return {
    _id: lead._id || lead.id,
    displayId: lead.id || student.personalId || lead.studentId || lead._id || "N/A",
    name: resolvedName,
    college: resolvedCollege,
    course: resolvedCourse,
    tenth: formatPct(tenthRaw),
    twelfth: formatPct(twelfthRaw),
    status: lead.status || "new",
    createdAt: lead.createdAt,
    original: lead,
    fullStudentRecord,
  };
}

const STATUS_LABELS = {
  new: "New",
  assigned: "Assigned",
  contacted: "Contacted",
  interested: "Interested",
  not_interested: "Not Interested",
  follow_up: "Follow Up",
  shared: "Shared",
  under_review: "Under Review",
  accepted: "Accepted",
  rejected: "Rejected",
  re_requested: "Re-Requested",
  converted: "Converted",
  closed: "Closed",
};

const IN_PROGRESS_STATUSES = new Set([
  "assigned",
  "contacted",
  "interested",
  "follow_up",
  "shared",
  "under_review",
  "re_requested",
]);

const CONVERTED_STATUSES = new Set(["accepted", "converted"]);

async function fetchLeadsFromApi() {
  const [unassignedRes, assignedRes] = await Promise.allSettled([
    managerAdminApi.getUnassignedLeads(),
    managerAdminApi.getAssignedLeads(),
  ]);

  const unassignedList =
    unassignedRes.status === "fulfilled" && unassignedRes.value
      ? Array.isArray(unassignedRes.value)
        ? unassignedRes.value
        : unassignedRes.value?.leads || unassignedRes.value?.data || unassignedRes.value?.students || []
      : [];

  const assignedList =
    assignedRes.status === "fulfilled" && assignedRes.value
      ? Array.isArray(assignedRes.value)
        ? assignedRes.value
        : assignedRes.value?.leads || assignedRes.value?.data || assignedRes.value?.students || []
      : [];

  const merged = [...unassignedList, ...assignedList];
  return merged.map(normalizeLead);
}

export default function AllLeadsPage({
  onViewStudentDetails,
  currentUserRole = "Manager Admin",
}) {
  const [leads, setLeads] = useState(() =>
    USE_DUMMY_API ? DUMMY_ALL_LEADS.map(normalizeLead) : []
  );
  const [loading, setLoading] = useState(!USE_DUMMY_API);
  const [searchTerm, setSearchTerm] = useState("");
  const [collegeFilter, setCollegeFilter] = useState("All Colleges");
  const [courseFilter, setCourseFilter] = useState("All Courses");
  const [statusFilter, setStatusFilter] = useState("All Status");
  const [viewingStudentLead, setViewingStudentLead] = useState(null);

  const [showDatePicker, setShowDatePicker] = useState(false);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [appliedRange, setAppliedRange] = useState({ start: "", end: "" });

  const datePickerRef = useRef(null);

  useEffect(() => {
    if (USE_DUMMY_API) {
      setLeads(DUMMY_ALL_LEADS.map(normalizeLead));
      setLoading(false);
      return;
    }

    let isMounted = true;
    setLoading(true);
    fetchLeadsFromApi()
      .then((apiLeads) => {
        if (isMounted) setLeads(apiLeads);
      })
      .catch(() => {
        if (isMounted) setLeads([]);
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (datePickerRef.current && !datePickerRef.current.contains(event.target)) {
        setShowDatePicker(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const collegeOptions = useMemo(() => {
    const set = new Set(leads.map((l) => l.college).filter((c) => c && c !== "N/A"));
    return ["All Colleges", ...Array.from(set)];
  }, [leads]);

  const courseOptions = useMemo(() => {
    const set = new Set();
    leads.forEach((l) => {
      l.course
        .split(",")
        .map((item) => item.trim())
        .filter((item) => item && item !== "N/A")
        .forEach((item) => set.add(item));
    });
    return ["All Courses", ...Array.from(set)];
  }, [leads]);

  if (viewingStudentLead) {
    return (
      <StudentLeadDetailsPage
        student={viewingStudentLead}
        currentUserRole={currentUserRole}
        onBack={() => setViewingStudentLead(null)}
      />
    );
  }

  const handleViewLead = (lead) => {
    const studentPayload = lead.fullStudentRecord || lead.original || lead;
    if (typeof onViewStudentDetails === "function") {
      onViewStudentDetails(studentPayload);
    } else {
      setViewingStudentLead(studentPayload);
    }
  };

  const getStatusClass = (status) => {
    if (CONVERTED_STATUSES.has(status)) return "accepted";
    if (status === "rejected" || status === "not_interested" || status === "closed") {
      return "rejected";
    }
    if (IN_PROGRESS_STATUSES.has(status)) return "in-progress";
    return "pending";
  };

  const formatStatusLabel = (status) =>
    STATUS_LABELS[status] || status.replaceAll("_", " ");

  const formatDisplayDate = (dateStr) => {
    if (!dateStr) return "";
    const date = new Date(dateStr);
    return date.toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const getDateButtonLabel = () => {
    if (appliedRange.start && appliedRange.end) {
      return `${formatDisplayDate(appliedRange.start)} - ${formatDisplayDate(appliedRange.end)}`;
    }
    if (appliedRange.start) {
      return `From ${formatDisplayDate(appliedRange.start)}`;
    }
    if (appliedRange.end) {
      return `Until ${formatDisplayDate(appliedRange.end)}`;
    }
    return "Select Date Range";
  };

  const handleApplyDate = () => {
    setAppliedRange({ start: startDate, end: endDate });
    setShowDatePicker(false);
  };

  const handleClearDate = () => {
    setStartDate("");
    setEndDate("");
    setAppliedRange({ start: "", end: "" });
    setShowDatePicker(false);
  };

  const filteredLeads = leads.filter((lead) => {
    const matchesSearch =
      lead.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      String(lead.displayId).toLowerCase().includes(searchTerm.toLowerCase());

    const matchesCollege =
      collegeFilter === "All Colleges" || lead.college === collegeFilter;

    const matchesCourse =
      courseFilter === "All Courses" ||
      lead.course
        .split(",")
        .map((c) => c.trim())
        .includes(courseFilter);

    const matchesStatus =
      statusFilter === "All Status" || lead.status === statusFilter;

    let matchesDate = true;
    if (lead.createdAt && (appliedRange.start || appliedRange.end)) {
      const leadDate = new Date(lead.createdAt).setHours(0, 0, 0, 0);
      if (appliedRange.start) {
        const start = new Date(appliedRange.start).setHours(0, 0, 0, 0);
        if (leadDate < start) matchesDate = false;
      }
      if (appliedRange.end) {
        const end = new Date(appliedRange.end).setHours(23, 59, 59, 999);
        if (leadDate > end) matchesDate = false;
      }
    }

    return matchesSearch && matchesCollege && matchesCourse && matchesStatus && matchesDate;
  });

  const hasActiveDate = Boolean(appliedRange.start || appliedRange.end);

  const totalLeadsCount = leads.length;
  const newLeadsCount = leads.filter((l) => l.status === "new").length;
  const inProgressCount = leads.filter((l) => IN_PROGRESS_STATUSES.has(l.status)).length;
  const convertedCount = leads.filter((l) => CONVERTED_STATUSES.has(l.status)).length;

  return (
    <div className="al-container">
      <div className="dashboard-header-box">
        <h1 className="al-header-title">All Leads</h1>
        <p className="al-header-sub">Admizan Panel / Manager Admin / All Leads</p>
      </div>

      <div className="al-metrics-grid">
        <div className="al-metric-card">
          <div>
            <p className="al-metric-label">Total Leads</p>
            <h3 className="al-metric-val">{totalLeadsCount}</h3>
          </div>
          <div className="al-metric-icon icon-blue">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
              <circle cx="9" cy="7" r="4" />
              <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
              <path d="M16 3.13a4 4 0 0 1 0 7.75" />
            </svg>
          </div>
        </div>

        <div className="al-metric-card">
          <div>
            <p className="al-metric-label">New Leads</p>
            <h3 className="al-metric-val">{newLeadsCount}</h3>
          </div>
          <div className="al-metric-icon icon-green">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
              <circle cx="9" cy="7" r="4" />
              <line x1="19" y1="8" x2="19" y2="14" />
              <line x1="22" y1="11" x2="16" y2="11" />
            </svg>
          </div>
        </div>

        <div className="al-metric-card">
          <div>
            <p className="al-metric-label">In Progress</p>
            <h3 className="al-metric-val">{inProgressCount}</h3>
          </div>
          <div className="al-metric-icon icon-amber">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
            </svg>
          </div>
        </div>

        <div className="al-metric-card">
          <div>
            <p className="al-metric-label">Converted</p>
            <h3 className="al-metric-val">{convertedCount}</h3>
          </div>
          <div className="al-metric-icon icon-purple">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="23 6 13.5 15.5 8.5 10.5 1 18" />
              <polyline points="17 6 23 6 23 12" />
            </svg>
          </div>
        </div>
      </div>

      <div className="al-filter-bar">
        <div className="al-search-box">
          <svg className="al-search-icon" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="11" cy="11" r="8" />
            <path d="m21 21-4.3-4.3" />
          </svg>
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search by student name or Personal ID..."
            className="al-search-input"
          />
        </div>

        <select
          value={collegeFilter}
          onChange={(e) => setCollegeFilter(e.target.value)}
          className="al-select"
        >
          {collegeOptions.map((college) => (
            <option key={college} value={college}>
              {college}
            </option>
          ))}
        </select>

        <select
          value={courseFilter}
          onChange={(e) => setCourseFilter(e.target.value)}
          className="al-select"
        >
          {courseOptions.map((course) => (
            <option key={course} value={course}>
              {course}
            </option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="al-select"
        >
          <option value="All Status">All Status</option>
          {Object.entries(STATUS_LABELS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>

        <div className="al-date-wrapper" ref={datePickerRef}>
          <button
            type="button"
            onClick={() => setShowDatePicker((prev) => !prev)}
            className={`al-date-btn ${hasActiveDate ? "active" : ""}`}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#0066ff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <rect width="18" height="18" x="3" y="4" rx="2" ry="2" />
              <line x1="16" x2="16" y1="2" y2="6" />
              <line x1="8" x2="8" y1="2" y2="6" />
              <line x1="3" x2="21" y1="10" y2="10" />
            </svg>
            <span>{getDateButtonLabel()}</span>
          </button>

          {showDatePicker && (
            <div className="al-date-popover">
              <div className="al-date-popover-header">
                <span>Select Custom Date Range</span>
                <button
                  type="button"
                  className="al-date-close"
                  onClick={() => setShowDatePicker(false)}
                >
                  ✕
                </button>
              </div>

              <div className="al-date-inputs-grid">
                <div className="al-date-field">
                  <label className="al-date-label">From Date</label>
                  <input
                    type="date"
                    value={startDate}
                    max={endDate || undefined}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="al-date-input"
                  />
                </div>

                <div className="al-date-field">
                  <label className="al-date-label">To Date</label>
                  <input
                    type="date"
                    value={endDate}
                    min={startDate || undefined}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="al-date-input"
                  />
                </div>
              </div>

              <div className="al-date-actions">
                <button
                  type="button"
                  onClick={handleClearDate}
                  className="al-date-clear-btn"
                >
                  Clear
                </button>
                <button
                  type="button"
                  onClick={handleApplyDate}
                  className="al-date-apply-btn"
                >
                  Apply Range
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="al-table-card">
        <div className="al-table-scroll">
          <table className="al-table">
            <thead>
              <tr>
                <th>Personal ID</th>
                <th>Student Name</th>
                <th>Selected College</th>
                <th>Course</th>
                <th>10th (%)</th>
                <th>12th (%)</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="8" className="al-loading-cell">
                    Loading leads...
                  </td>
                </tr>
              ) : (
                filteredLeads.length > 0 &&
                filteredLeads.map((lead) => (
                  <tr key={lead._id}>
                    <td className="al-td-bold">{lead.displayId}</td>
                    <td className="al-td-semi">{lead.name}</td>
                    <td>{lead.college}</td>
                    <td>{lead.course}</td>
                    <td>{lead.tenth}</td>
                    <td>{lead.twelfth}</td>
                    <td>
                      <span className={`al-status-badge ${getStatusClass(lead.status)}`}>
                        {formatStatusLabel(lead.status)}
                      </span>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="al-view-btn"
                        onClick={() => handleViewLead(lead)}
                      >
                        View
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {!loading && filteredLeads.length === 0 && (
          <div className="al-empty-box">
            <div className="al-empty-circle">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10" />
                <line x1="12" y1="8" x2="12" y2="12" />
                <line x1="12" y1="16" x2="12.01" y2="16" />
              </svg>
            </div>
            <p className="al-empty-title">No leads recorded yet</p>
            <p className="al-empty-desc">
              Incoming student intake leads will appear here once connected to backend APIs.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}