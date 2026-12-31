import React, { useState, useEffect, useCallback } from 'react';
import './CollegeAdminDashboard.css';
import CollegeLeadsPage from './CollegeLeadsPage';
import AddCollegePage from './AddCollegePage';
import MemberAccountsPage from './MemberAccountsPage';
import { collegeApi } from '../../services/collegeApi';

const API_BASE = (
  import.meta.env.VITE_API_URL || 'http://localhost:8000/api'
).replace(/\/+$/, '');
const LEADS_API_URL = `${API_BASE}/leads`;

const EMPTY_COLLEGE = {
  _id: null,
  collegeName: 'College Portal',
  collegeCode: '-',
  establishedYear: '-',
  institutionType: '-',
  affiliatedUniversity: '-',
  approvedBy: '-',
  city: '-',
  state: '-',
  totalStudents: 0,
  facultyCount: 0,
  totalDepartments: 0,
  bgImage: '',
  approvalStatus: '',
};

const ADD_COLLEGE_SUB_ITEMS = [
  { id: 'college-info', step: 1, label: 'College Information' },
  { id: 'courses-offered', step: 2, label: 'Courses Offered' },
  { id: 'placement-support', step: 3, label: 'Placement Support' },
  { id: 'facilities', step: 4, label: 'Facilities' },
  { id: 'upload-images', step: 5, label: 'Upload Images' },
];

function mapLeadStatusLabel(status) {
  if (status === 'accepted' || status === 'converted') return 'Approved';
  if (status === 'under_review') return 'Under Review';
  if (status === 'rejected') return 'Rejected';
  return 'Pending';
}

function mapBackendLeadToDashboardRow(lead, index) {
  const student = lead.student || null;
  const courses = Array.isArray(lead.interestedCourses)
    ? lead.interestedCourses
        .map((c) =>
          typeof c === 'string' ? c : c?.courseName || c?.name || c?.title
        )
        .filter(Boolean)
    : [];

  return {
    personal_id: student?.studentId || lead._id || `LEAD-${index + 1}`,
    student_name: student?.fullName || 'Hidden until Accepted',
    course_name: courses.join(', ') || 'Not Specified',
    tenth_percentage: '-',
    twelfth_percentage: '-',
    status: mapLeadStatusLabel(lead.status),
    applicationDate: lead.createdAt
      ? new Date(lead.createdAt).toLocaleDateString('en-IN', {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
        })
      : '-',
  };
}

export default function CollegeAdminDashboard({ onLogout }) {
  const [activeMenu, setActiveMenu] = useState('c-dashboard');
  const [addCollegeExpanded, setAddCollegeExpanded] = useState(false);
  const [addCollegeStep, setAddCollegeStep] = useState(1);
  const [activeSubTab, setActiveSubTab] = useState('college-info');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [college, setCollege] = useState(EMPTY_COLLEGE);
  const [bgBroken, setBgBroken] = useState(false);

  const [leads, setLeads] = useState([]);
  const [myColleges, setMyColleges] = useState([]);
  const [dashboardStats, setDashboardStats] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadDashboardData = useCallback(async () => {
    setLoading(true);
    try {
      const [dashRes, colRes, leadsRes] = await Promise.allSettled([
        collegeApi.getDashboard(),
        collegeApi.getMyColleges(),
        fetch(LEADS_API_URL, { method: 'GET', credentials: 'include' }).then((r) =>
          r.ok ? r.json() : null
        ),
      ]);

      if (dashRes.status === 'fulfilled' && dashRes.value?.data) {
        setDashboardStats(dashRes.value.data);
      }

      if (
        colRes.status === 'fulfilled' &&
        Array.isArray(colRes.value?.data) &&
        colRes.value.data.length > 0
      ) {
        const list = colRes.value.data;
        setMyColleges(list);
        const first = list[0];
        setCollege({
          ...EMPTY_COLLEGE,
          _id: first._id || null,
          collegeName: first.collegeName || 'College Portal',
          collegeCode: first.collegeCode || '-',
          establishedYear: first.establishedYear || '-',
          institutionType: first.category || first.institutionType || '-',
          affiliatedUniversity: first.affiliation || '-',
          approvedBy: first.approvedBy || '-',
          city: first.district || '-',
          state: first.state || '-',
          totalStudents: Number(first.totalStudents) || 0,
          facultyCount: Number(first.facultyCount) || 0,
          totalDepartments: Number(first.totalDepartments) || 0,
          bgImage: first.coverImageUrl || '',
          approvalStatus: first.approvalStatus || '',
        });
        setBgBroken(false);
      } else {
        setMyColleges([]);
        setCollege(EMPTY_COLLEGE);
      }

      if (leadsRes.status === 'fulfilled' && leadsRes.value?.success) {
        const backendLeads = Array.isArray(leadsRes.value?.data?.leads)
          ? leadsRes.value.data.leads
          : Array.isArray(leadsRes.value?.leads)
            ? leadsRes.value.leads
            : [];
        setLeads(backendLeads.map(mapBackendLeadToDashboardRow));
      } else {
        setLeads([]);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboardData();
  }, [loadDashboardData]);

  // Listen when "Set as Background" is clicked inside UploadImagesPage / AddCollegePage
  useEffect(() => {
    const handleAdminBgEvent = (event) => {
      const nextBg = event?.detail || '';
      setCollege((prev) => ({
        ...prev,
        bgImage: nextBg,
      }));
      setBgBroken(false);
    };

    window.addEventListener('setCollegeAdminBackground', handleAdminBgEvent);
    return () => {
      window.removeEventListener('setCollegeAdminBackground', handleAdminBgEvent);
    };
  }, []);

  const getStatusClass = (status) => {
    switch (status) {
      case 'Approved':
        return 'approved';
      case 'Under Review':
        return 'review';
      default:
        return 'pending';
    }
  };

  const handleSyncCollegeName = (enteredName) => {
    const nextName = (enteredName || '').trim();
    if (!nextName) return;
    setCollege((prev) => ({
      ...prev,
      collegeName: nextName,
    }));
  };

  const handleCollegeSavedFromPage = (savedPayload) => {
    if (savedPayload?.collegeName) {
      handleSyncCollegeName(savedPayload.collegeName);
    }
    loadDashboardData();
  };

  const handleAddCollegeParentClick = () => {
    setActiveMenu('c-add-college');
    setAddCollegeExpanded((prev) => (activeMenu === 'c-add-college' ? !prev : true));
    setAddCollegeStep(1);
    setActiveSubTab('college-info');
  };

  const handleSubItemClick = (subItem) => {
    setActiveMenu('c-add-college');
    setAddCollegeExpanded(true);
    setActiveSubTab(subItem.id);
    setAddCollegeStep(subItem.step);
    setSidebarOpen(false);
  };

  const totalLeads = dashboardStats?.totalAllocatedLeads ?? leads.length;
  const pendingCount =
    dashboardStats?.pendingVerification ??
    leads.filter((l) => l.status === 'Pending' || l.status === 'Under Review').length;
  const approvedCount =
    dashboardStats?.confirmedAdmission ??
    leads.filter((l) => l.status === 'Approved').length;

  return (
    <div className="cad-container">
      {sidebarOpen && (
        <div className="cad-sidebar-overlay" onClick={() => setSidebarOpen(false)} />
      )}

      <aside className={`cad-sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div>
          <div className="cad-sidebar-header">
            <div className="cad-sidebar-brand">
              <div className="cad-logo-badge">
                <img src="/brand_logo.png" alt="Admizan Logo" className="cad-logo-img" />
              </div>
              <div>
                <h2 className="cad-sidebar-title">College Admin</h2>
                <p className="cad-sidebar-sub">{college.collegeName}</p>
              </div>
            </div>

            <button
              type="button"
              className="cad-drawer-close-btn"
              onClick={() => setSidebarOpen(false)}
              aria-label="Close Sidebar"
            >
              ✕
            </button>
          </div>

          <p className="cad-menu-label">MAIN NAVIGATION</p>
          <nav className="cad-nav">
            <button
              type="button"
              onClick={() => {
                setActiveMenu('c-dashboard');
                setSidebarOpen(false);
              }}
              className={`cad-nav-btn ${activeMenu === 'c-dashboard' ? 'active' : ''}`}
            >
              <span>Dashboard</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveMenu('c-leads');
                setSidebarOpen(false);
              }}
              className={`cad-nav-btn ${activeMenu === 'c-leads' ? 'active' : ''}`}
            >
              <span>Leads</span>
            </button>

            {/* Add College Expandable Parent & Sub-Menu */}
            <div className="cad-nav-group">
              <button
                type="button"
                onClick={handleAddCollegeParentClick}
                className={`cad-nav-btn cad-nav-parent ${
                  activeMenu === 'c-add-college' ? 'active' : ''
                }`}
              >
                <span>Add College</span>
                <span className="cad-chevron">
                  {addCollegeExpanded ? '▾' : '▸'}
                </span>
              </button>

              {addCollegeExpanded && (
                <div className="cad-sub-menu">
                  {ADD_COLLEGE_SUB_ITEMS.map((sub) => (
                    <button
                      key={sub.id}
                      type="button"
                      onClick={() => handleSubItemClick(sub)}
                      className={`cad-sub-nav-btn ${
                        activeMenu === 'c-add-college' && activeSubTab === sub.id
                          ? 'active'
                          : ''
                      }`}
                    >
                      <span className="cad-sub-dot" />
                      <span>{sub.label}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => {
                setActiveMenu('c-members');
                setSidebarOpen(false);
              }}
              className={`cad-nav-btn ${activeMenu === 'c-members' ? 'active' : ''}`}
            >
              <span>Member Accounts</span>
            </button>
          </nav>
        </div>

        <div className="cad-role-card">
          <p className="cad-role-title">{college.collegeName}</p>
          <p className="cad-role-desc">
            Manage college profile, assigned leads, and staff accounts.
          </p>
        </div>
      </aside>

      <div className="cad-main">
        {!bgBroken && college.bgImage && (
          <img
            src={college.bgImage}
            alt={`${college.collegeName} campus`}
            className="cad-bg-image"
            onError={() => setBgBroken(true)}
          />
        )}
        <div className="cad-bg-overlay" />

        <header className="cad-header">
          <button
            type="button"
            className="cad-hamburger-btn"
            onClick={() => setSidebarOpen(true)}
            aria-label="Open Navigation"
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#0f172a" strokeWidth="2.5">
              <line x1="3" y1="6" x2="21" y2="6" />
              <line x1="3" y1="12" x2="21" y2="12" />
              <line x1="3" y1="18" x2="21" y2="18" />
            </svg>
          </button>

          <div className="cad-header-actions">
            <div className="cad-preview-pill">
              <span>
                {college.collegeName}
                {myColleges[0]?.approvalStatus
                  ? ` • Status: ${myColleges[0].approvalStatus}`
                  : ''}
              </span>
            </div>

            <div className="cad-profile-pill">
              <div className="cad-profile-avatar">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
                  <circle cx="12" cy="7" r="4" />
                </svg>
              </div>
              <div className="cad-profile-info">
                <p className="cad-profile-name">College Admin</p>
                <p className="cad-profile-role">{college.collegeName}</p>
              </div>
            </div>

            <button type="button" onClick={onLogout} className="cad-logout-btn">
              <span>Logout</span>
            </button>
          </div>
        </header>

        <main className="cad-body">
          {activeMenu === 'c-dashboard' && (
            <>
              <div>
                <h1 className="cad-title">{college.collegeName} — Dashboard</h1>
                <p className="cad-breadcrumb">
                  Admizan Panel / {college.collegeName} / Overview
                </p>
              </div>

              <div className="cad-college-banner">
                {!bgBroken && college.bgImage && (
                  <img
                    src={college.bgImage}
                    alt={college.collegeName}
                    className="cad-banner-bg"
                    onError={() => setBgBroken(true)}
                  />
                )}
                <div className="cad-banner-content">
                  <div className="cad-banner-left">
                    {college.collegeCode && college.collegeCode !== '-' && (
                      <span className="cad-badge-code">{college.collegeCode}</span>
                    )}
                    <h3 className="cad-banner-heading">
                      {college.collegeName}
                      {college.institutionType !== '-'
                        ? ` (${college.institutionType})`
                        : ''}
                    </h3>
                    <p className="cad-banner-sub">
                      {myColleges.length > 0
                        ? `Estd. ${college.establishedYear} • ${college.affiliatedUniversity} • ${college.city}, ${college.state}`
                        : 'No college profile added yet. Go to Add College to submit your college.'}
                    </p>
                  </div>

                  <div className="cad-banner-metrics">
                    <div className="cad-banner-metric-item">
                      <p className="cad-banner-metric-lbl">STUDENTS</p>
                      <p className="cad-banner-metric-val blue">{college.totalStudents}</p>
                    </div>
                    <div className="cad-banner-metric-item">
                      <p className="cad-banner-metric-lbl">FACULTY</p>
                      <p className="cad-banner-metric-val dark">{college.facultyCount}</p>
                    </div>
                    <div className="cad-banner-metric-item">
                      <p className="cad-banner-metric-lbl">DEPARTMENTS</p>
                      <p className="cad-banner-metric-val green">{college.totalDepartments}</p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="cad-stats-grid">
                <div className="cad-stat-card">
                  <div>
                    <p className="cad-stat-label">Total Allocated Leads</p>
                    <h3 className="cad-stat-val blue">{totalLeads}</h3>
                  </div>
                  <div className="cad-stat-icon blue">👥</div>
                </div>

                <div className="cad-stat-card">
                  <div>
                    <p className="cad-stat-label">Pending Verification</p>
                    <h3 className="cad-stat-val amber">{pendingCount}</h3>
                  </div>
                  <div className="cad-stat-icon amber">!</div>
                </div>

                <div className="cad-stat-card">
                  <div>
                    <p className="cad-stat-label">Confirmed Admissions</p>
                    <h3 className="cad-stat-val green">{approvedCount}</h3>
                  </div>
                  <div className="cad-stat-icon green">✓</div>
                </div>
              </div>

              <div className="cad-privacy-callout">
                <div>
                  <h4 className="cad-privacy-title">
                    Student Privacy Protection Policy Active
                  </h4>
                  <p className="cad-privacy-desc">
                    Personal contact numbers remain hidden until a lead is accepted.
                  </p>
                </div>
              </div>

              <div className="cad-table-card">
                <div className="cad-table-header">
                  <div>
                    <h2 className="cad-table-title">Assigned Student Candidates</h2>
                    <p className="cad-table-sub">
                      Showing latest candidates assigned to your account
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setActiveMenu('c-leads')}
                    className="cad-view-btn"
                  >
                    <span>View Leads</span>
                  </button>
                </div>

                <div className="cad-table-scroll">
                  <table className="cad-table">
                    <thead>
                      <tr>
                        <th>Action</th>
                        <th>Personal ID</th>
                        <th>Candidate Name</th>
                        <th>Interested Courses</th>
                        <th>10th / 12th (%)</th>
                        <th>Application Date</th>
                        <th>Admission Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {loading ? (
                        <tr>
                          <td colSpan={7} style={{ textAlign: 'center', padding: '20px' }}>
                            Loading assigned leads...
                          </td>
                        </tr>
                      ) : leads.length === 0 ? (
                        <tr>
                          <td colSpan={7} style={{ textAlign: 'center', padding: '20px' }}>
                            No assigned leads yet.
                          </td>
                        </tr>
                      ) : (
                        leads.map((item) => (
                          <tr key={item.personal_id}>
                            <td>
                              <button
                                type="button"
                                onClick={() => setActiveMenu('c-leads')}
                                className="cad-view-btn"
                              >
                                <span>View ID</span>
                              </button>
                            </td>
                            <td className="cad-td-id">{item.personal_id}</td>
                            <td className="cad-td-name">{item.student_name}</td>
                            <td className="cad-td-course">{item.course_name}</td>
                            <td>
                              {item.tenth_percentage} / {item.twelfth_percentage}
                            </td>
                            <td className="cad-td-date">{item.applicationDate}</td>
                            <td>
                              <span className={`cad-badge ${getStatusClass(item.status)}`}>
                                {item.status}
                              </span>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}

          {activeMenu === 'c-leads' && <CollegeLeadsPage />}

          {activeMenu === 'c-add-college' && (
            <AddCollegePage
              initialStep={addCollegeStep}
              onStepChange={(step) => {
                setAddCollegeStep(step);
                const matched = ADD_COLLEGE_SUB_ITEMS.find((s) => s.step === step);
                if (matched) setActiveSubTab(matched.id);
              }}
              onCollegeNameChange={handleSyncCollegeName}
              onCollegeSaved={handleCollegeSavedFromPage}
              onCancel={() => setActiveMenu('c-dashboard')}
            />
          )}

          {activeMenu === 'c-members' && <MemberAccountsPage />}
        </main>
      </div>
    </div>
  );
}