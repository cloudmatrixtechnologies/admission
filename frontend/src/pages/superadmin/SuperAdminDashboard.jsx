import React, { useEffect, useState, useRef, useMemo } from 'react';
import './SuperAdmin.css';
import AllLeadsPage from './AllLeadsPage';
import AdminAccountsPage from './AdminAccountsPage';
import CreateAdminAccountPage from './CreateAdminAccountPage';
import AdminAccountDetailsPage from './AdminAccountDetailsPage';
import StudentLeadDetailsPage from './StudentLeadDetailsPage';
import RegistrationLeadsPage, {
  fetchStudentsFromBackend,
} from './RegistrationLeadsPage';
import TelecallerActivityPage from './TelecallerActivityPage';
import FollowUpResultsPage from './FollowUpResultsPage';
import { superAdminApi } from '../../services/apiClient';
import { reportApi } from '../../services/reportApi';
import { useAuth } from '../../context/AuthContext';
import AdminAccountSecurityModal from '../../components/modals/AdminAccountSecurityModal';
import CollegeRequestsPage from './CollegeRequestsPage';

const EMPTY_METRICS = {
  totalLeads: '0',
  adminAccounts: '0',
  pendingFollowups: '0',
  callsCompleted: '0',
};

const EMPTY_FOLLOWUP_SUMMARY = [
  { label: 'Follow-up Today', count: 0, tone: 'blue' },
  { label: 'Interested', count: 0, tone: 'sky' },
  { label: 'Converted', count: 0, tone: 'green' },
  { label: 'Not Interested', count: 0, tone: 'red' },
  { label: 'Accepted', count: 0, tone: 'amber' },
  { label: 'Rejected', count: 0, tone: 'indigo' },
];

const ROLE_SUBTITLE_MAP = {
  superadmin: 'Administrator',
  manageradmin: 'Manager',
  collegeadmin: 'College Staff',
  collegestaff: 'College Staff',
  consultationadmin: 'Consultation Staff',
  consultationstaff: 'Consultation Staff',
  telecaller: 'Telecaller',
};

function normalizeRole(role) {
  return String(role || '').replace(/[\s_-]+/g, '').toLowerCase();
}

function getSecurityStorageKey(user) {
  const id = user?._id || user?.id || user?.mobileNumber || user?.mobile || 'default';
  return `sa_security_credentials_updated_${id}`;
}

function readSecurityCompleted(user) {
  try {
    return localStorage.getItem(getSecurityStorageKey(user)) === '1';
  } catch {
    return false;
  }
}

function dedupeRegistrationLeads(backendStudents = []) {
  const merged = new Map();
  (Array.isArray(backendStudents) ? backendStudents : []).forEach((item, idx) => {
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
}

export default function SuperAdminDashboard({ onLogout }) {
  const { user, setUser } = useAuth();
  const currentRole = user?.role;

  const [activeMenu, setActiveMenu] = useState('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [adminAccounts, setAdminAccounts] = useState([]);
  const [selectedAccount, setSelectedAccount] = useState(null);
  const [selectedStudentLead, setSelectedStudentLead] = useState(null);
  const [registrationLeadsList, setRegistrationLeadsList] = useState([]);

  const [recentLeads, setRecentLeads] = useState([]);
  const [metrics, setMetrics] = useState(EMPTY_METRICS);
  const [telecallerPreview, setTelecallerPreview] = useState([]);
  const [followupSummary, setFollowupSummary] = useState(EMPTY_FOLLOWUP_SUMMARY);
  const [authBlocked, setAuthBlocked] = useState(false);

  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [securityModalMode, setSecurityModalMode] = useState(null); // null | 'mobile' | 'password'
  const profileMenuRef = useRef(null);

  const securityStorageKey = useMemo(() => getSecurityStorageKey(user), [user]);
  const [showSecuritySuggestion, setShowSecuritySuggestion] = useState(
    () => !readSecurityCompleted(user)
  );

  useEffect(() => {
    setShowSecuritySuggestion(!readSecurityCompleted(user));
  }, [securityStorageKey, user]);

  const markSecurityCredentialsUpdated = () => {
    setShowSecuritySuggestion(false);
    try {
      localStorage.setItem(securityStorageKey, '1');
    } catch {
      // ignore storage errors
    }
  };

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (profileMenuRef.current && !profileMenuRef.current.contains(event.target)) {
        setProfileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Load registration leads from backend only
  useEffect(() => {
    if (authBlocked) return;
    let active = true;

    const loadRegistrationLeads = async () => {
      try {
        const { students, unauthorized } = await fetchStudentsFromBackend(false);
        if (!active) return;

        if (unauthorized) {
          setAuthBlocked(true);
          setRegistrationLeadsList([]);
          return;
        }

        setRegistrationLeadsList(dedupeRegistrationLeads(students));
      } catch {
        if (active) setRegistrationLeadsList([]);
      }
    };

    loadRegistrationLeads();

    return () => {
      active = false;
    };
  }, [authBlocked]);

  // Load admin accounts safely
  useEffect(() => {
    if (authBlocked || !currentRole) return;
    let active = true;

    superAdminApi
      .listAdmins({}, { role: currentRole })
      .then((list) => {
        if (!active || !Array.isArray(list)) return;
        setAdminAccounts(list);
        setMetrics((prev) => ({
          ...prev,
          adminAccounts: String(list.length),
        }));
      })
      .catch((err) => {
        if (err?.status === 401 && active) {
          setAuthBlocked(true);
        }
      });

    return () => {
      active = false;
    };
  }, [authBlocked, currentRole]);

  // Load reports safely (prevents duplicate 401 spam)
  useEffect(() => {
    if (authBlocked) return;
    let active = true;

    Promise.allSettled([
      reportApi.getSummary(),
      reportApi.getConversion(),
      reportApi.getTelecallerPerformance(),
      reportApi.getFollowUpResults(),
    ]).then(([summaryRes, conversionRes, perfRes, followUpRes]) => {
      if (!active) return;

      const results = [summaryRes, conversionRes, perfRes, followUpRes];
      const allUnauthorized = results.every(
        (r) => r.status === 'rejected' && r.reason?.status === 401
      );
      if (allUnauthorized) {
        setAuthBlocked(true);
        return;
      }

      const statusRows =
        summaryRes.status === 'fulfilled' && Array.isArray(summaryRes.value?.report)
          ? summaryRes.value.report
          : [];
      const convRows =
        conversionRes.status === 'fulfilled' && Array.isArray(conversionRes.value?.report)
          ? conversionRes.value.report
          : [];
      const perfRows =
        perfRes.status === 'fulfilled' && Array.isArray(perfRes.value?.report)
          ? perfRes.value.report
          : [];
      const followUpRows =
        followUpRes.status === 'fulfilled' && Array.isArray(followUpRes.value?.report)
          ? followUpRes.value.report
          : [];

      const byStatus = Object.fromEntries(
        statusRows.map((s) => [s._id, Number(s.total || 0)])
      );
      const totalLeadsNum =
        convRows[0]?.totalLeads ??
        statusRows.reduce((acc, s) => acc + Number(s.total || 0), 0);

      let totalCompletedCalls = 0;
      const mappedTelecallers = perfRows.map((r) => {
        const assigned = Number(r.totalLeads || 0);
        const completed =
          Number(r.interestedLeads || 0) +
          Number(r.acceptedLeads || 0) +
          Number(r.rejectedLeads || 0) +
          Number(r.convertedLeads || 0);
        totalCompletedCalls += completed;
        return {
          name: r.telecallerName || 'Telecaller',
          assigned,
          completed,
          pending: Math.max(assigned - completed, 0),
        };
      });

      setTelecallerPreview(mappedTelecallers.slice(0, 5));

      setMetrics((prev) => ({
        ...prev,
        totalLeads: totalLeadsNum.toLocaleString(),
        pendingFollowups: String(byStatus.follow_up ?? 0),
        callsCompleted: totalCompletedCalls.toLocaleString(),
      }));

      setFollowupSummary([
        { label: 'Follow-up Today', count: byStatus.follow_up ?? 0, tone: 'blue' },
        { label: 'Interested', count: byStatus.interested ?? 0, tone: 'sky' },
        { label: 'Converted', count: byStatus.converted ?? 0, tone: 'green' },
        { label: 'Not Interested', count: byStatus.not_interested ?? 0, tone: 'red' },
        { label: 'Accepted', count: byStatus.accepted ?? 0, tone: 'amber' },
        { label: 'Rejected', count: byStatus.rejected ?? 0, tone: 'indigo' },
      ]);

      const mappedRecent = followUpRows.slice(0, 5).map((item, idx) => {
        const studentObj =
          typeof item.student === 'object' && item.student !== null ? item.student : {};
        return {
          id: item.leadId || item._id || `LEAD-${idx + 1}`,
          name: studentObj.name || item.student || '—',
          college: item.collegeName || item.selectedCollege || '—',
          course: item.course || item.stream || '—',
          status: item.status || 'Pending',
        };
      });
      setRecentLeads(mappedRecent);
    });

    return () => {
      active = false;
    };
  }, [authBlocked]);

  const menuItems = [
    { id: 'dashboard', label: 'Dashboard' },
    { id: 'all-leads', label: 'All Leads' },
    { id: 'registration-leads', label: 'Registration Leads' },
    { id: 'admin-accounts', label: 'Admin Accounts' },
    { id: 'telecaller-activity', label: 'Telecaller Activity' },
    { id: 'follow-up-results', label: 'Follow-up Results' },
    { id: 'college-requests', label: 'College Approvals' },
  ];

  const getStatusClass = (status) => {
    switch (status) {
      case 'Accepted':
      case 'accepted':
      case 'converted':
      case 'Active':
        return 'accepted';
      case 'Rejected':
      case 'rejected':
      case 'not_interested':
      case 'Inactive':
        return 'rejected';
      default:
        return 'pending';
    }
  };

  const handleOpenStudentDetails = (student) => {
    setSelectedStudentLead(student);
    setActiveMenu('student-lead-details');
  };

  const dashboardRegistrationLeads = registrationLeadsList.slice(0, 5);
  const roleKey = normalizeRole(currentRole);
  const profileTitle =
    roleKey === 'superadmin' ? 'Super Admin' : user?.fullName || user?.name || 'Super Admin';
  const profileSubtitle = ROLE_SUBTITLE_MAP[roleKey] || 'Administrator';

  return (
    <div className="sa-container">
      {sidebarOpen && (
        <div
          className="sa-sidebar-overlay"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* ================= LEFT SIDEBAR ================= */}
      <aside className={`sa-sidebar ${sidebarOpen ? 'mobile-open' : ''}`}>
        <div>
          <div className="sa-sidebar-header">
            <div className="sa-sidebar-brand">
              <div className="sa-logo-badge">
                <img
                  src="/brand_logo.png"
                  alt="Admizan Logo"
                  className="sa-logo-img"
                />
              </div>
              <div>
                <h2 className="sa-sidebar-title">Admizan Panel</h2>
                <p className="sa-sidebar-sub">Super Admin</p>
              </div>
            </div>
            <button
              type="button"
              className="sa-drawer-close-btn"
              onClick={() => setSidebarOpen(false)}
              aria-label="Close Menu"
            >
              ✕
            </button>
          </div>

          <p className="sa-menu-label">MAIN MENU</p>
          <nav className="sa-nav">
            {menuItems.map((item) => {
              const isSelected =
                activeMenu === item.id ||
                (item.id === 'all-leads' &&
                  activeMenu === 'student-lead-details') ||
                (item.id === 'admin-accounts' &&
                  (activeMenu === 'create-account' ||
                    activeMenu === 'account-details'));
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveMenu(item.id);
                    setSidebarOpen(false);
                  }}
                  className={`sa-nav-btn ${isSelected ? 'active' : ''}`}
                >
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="sa-role-card">
          <p className="sa-role-title">Super Admin Access</p>
          <p className="sa-role-desc">
            Full access to view all leads and manage accounts.
          </p>
        </div>
      </aside>

      {/* ================= RIGHT MAIN WORKSPACE ================= */}
      <div className="sa-main">
        <header className="sa-header">
          <button
            type="button"
            className="sa-mobile-toggle-btn"
            onClick={() => setSidebarOpen(!sidebarOpen)}
            aria-label="Toggle Menu"
          >
            <svg
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
            >
              <line x1="3" y1="12" x2="21" y2="12" />
              <line x1="3" y1="6" x2="21" y2="6" />
              <line x1="3" y1="18" x2="21" y2="18" />
            </svg>
          </button>

          <div className="sa-header-right">
            <div ref={profileMenuRef} className="sa-profile-menu-wrap">
              <button
                type="button"
                onClick={() => setProfileMenuOpen((prev) => !prev)}
                className="sa-profile-pill"
              >
                <div className="sa-profile-text">
                  <p className="sa-profile-name">{profileTitle}</p>
                  <p className="sa-profile-role">{profileSubtitle}</p>
                </div>
              </button>

              {profileMenuOpen && (
                <div className="sa-profile-popover">
                  <div className="sa-profile-popover-head">
                    <div className="sa-profile-popover-name">
                      {user?.fullName || user?.name || 'Super Admin'}
                    </div>
                    <div className="sa-profile-popover-meta">
                      {user?.mobileNumber
                        ? `+91 ${String(user.mobileNumber).replace(/^\+?91/, '')}`
                        : 'Account Security'}
                    </div>
                  </div>
                  <button
                    type="button"
                    className="sa-profile-popover-item"
                    onClick={() => {
                      setProfileMenuOpen(false);
                      setSecurityModalMode('mobile');
                    }}
                  >
                    <span>Change Mobile Number</span>
                    <span>→</span>
                  </button>
                  <button
                    type="button"
                    className="sa-profile-popover-item"
                    onClick={() => {
                      setProfileMenuOpen(false);
                      setSecurityModalMode('password');
                    }}
                  >
                    <span>Change Password</span>
                    <span>→</span>
                  </button>
                </div>
              )}
            </div>
            <button type="button" onClick={onLogout} className="sa-logout-btn">
              <span>Logout</span>
            </button>
          </div>
        </header>

        <main className="sa-body">
          {activeMenu === 'dashboard' && (
            <>
              <div className="dashboard-header-box">
                <h1 className="sa-page-title">Dashboard</h1>
                <p className="sa-page-sub">
                  Admizan Panel / Super Admin / Dashboard
                </p>
              </div>

              {showSecuritySuggestion && (
                <div className="sa-security-suggestion">
                  <div>
                    <p className="sa-security-suggestion-title">
                      Security Suggestion: Update your credentials
                    </p>
                    <p className="sa-security-suggestion-sub">
                      Change your registered mobile number or password anytime for safer admin access.
                    </p>
                  </div>
                  <div className="sa-security-suggestion-actions">
                    <button
                      type="button"
                      className="sa-suggestion-btn secondary"
                      onClick={() => {
                        setSecurityModalMode('mobile');
                      }}
                    >
                      Change Number
                    </button>
                    <button
                      type="button"
                      className="sa-suggestion-btn"
                      onClick={() => {
                        setSecurityModalMode('password');
                      }}
                    >
                      Change Password
                    </button>
                  </div>
                </div>
              )}

              {authBlocked && (
                <div className="sa-card" style={{ marginBottom: '16px', padding: '12px 16px' }}>
                  Session expired or unauthorized. Please log in again to load live reports.
                </div>
              )}

              <div className="sa-metrics-grid">
                <div className="sa-metric-card">
                  <div>
                    <p className="sa-metric-name">Total Leads</p>
                    <h3 className="sa-metric-count metric-blue">
                      {metrics.totalLeads}
                    </h3>
                  </div>
                </div>
                <div className="sa-metric-card">
                  <div>
                    <p className="sa-metric-name">Admin Accounts</p>
                    <h3 className="sa-metric-count metric-green">
                      {metrics.adminAccounts}
                    </h3>
                  </div>
                </div>
                <div className="sa-metric-card">
                  <div>
                    <p className="sa-metric-name">Pending Follow-ups</p>
                    <h3 className="sa-metric-count metric-amber">
                      {metrics.pendingFollowups}
                    </h3>
                  </div>
                </div>
                <div className="sa-metric-card">
                  <div>
                    <p className="sa-metric-name">Calls Completed</p>
                    <h3 className="sa-metric-count metric-purple">
                      {metrics.callsCompleted}
                    </h3>
                  </div>
                </div>
              </div>

              <div className="sa-dashboard-grid">
                <div className="sa-card sa-section-card">
                  <div className="sa-section-header">
                    <h2 className="sa-section-heading">Recent Leads</h2>
                    <button
                      type="button"
                      onClick={() => setActiveMenu('all-leads')}
                      className="sa-view-all-btn"
                    >
                      View All &gt;
                    </button>
                  </div>
                  <div className="sa-table-scroll">
                    <table className="sa-dash-table">
                      <thead>
                        <tr>
                          <th>Personal ID</th>
                          <th>Student Name</th>
                          <th>Selected College</th>
                          <th>Course</th>
                          <th>Status</th>
                          <th className="sa-th-right">Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {recentLeads.length === 0 ? (
                          <tr>
                            <td colSpan="6" className="sa-td-sub">
                              No recent leads available.
                            </td>
                          </tr>
                        ) : (
                          recentLeads.map((lead) => (
                            <tr key={lead.id}>
                              <td className="sa-td-bold">{lead.id}</td>
                              <td className="sa-td-semi">{lead.name}</td>
                              <td className="sa-td-sub">{lead.college}</td>
                              <td>{lead.course}</td>
                              <td>
                                <span
                                  className={`sa-status-pill ${getStatusClass(
                                    lead.status
                                  )}`}
                                >
                                  {lead.status}
                                </span>
                              </td>
                              <td className="sa-td-right">
                                <button
                                  type="button"
                                  onClick={() => setActiveMenu('all-leads')}
                                  className="sa-table-view-btn"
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
                </div>

                <div className="sa-card sa-section-card">
                  <div className="sa-section-header">
                    <h2 className="sa-section-heading">Registration Leads</h2>
                    <button
                      type="button"
                      onClick={() => setActiveMenu('registration-leads')}
                      className="sa-view-all-btn"
                    >
                      View All &gt;
                    </button>
                  </div>
                  <div className="sa-table-scroll">
                    <table className="sa-dash-table">
                      <thead>
                        <tr>
                          <th>Student ID</th>
                          <th>Student Name</th>
                          <th>Father Name</th>
                          <th>Mother Name</th>
                          <th>Parent Mobile</th>
                          <th className="sa-th-right">Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {dashboardRegistrationLeads.length === 0 ? (
                          <tr>
                            <td colSpan="6" className="sa-td-sub">
                              No registration leads available.
                            </td>
                          </tr>
                        ) : (
                          dashboardRegistrationLeads.map((item, idx) => {
                            const father = item.family?.father || item.parentAccount || {};
                            const mother = item.family?.mother || {};
                            return (
                              <tr key={item.studentId || item.id || item._id || idx}>
                                <td className="sa-td-bold">
                                  {item.studentId || item.id || item._id}
                                </td>
                                <td className="sa-td-semi">
                                  {item.fullName || '—'}
                                </td>
                                <td className="sa-td-sub">
                                  {father.fullName || '—'}
                                </td>
                                <td>{mother.fullName || '—'}</td>
                                <td className="sa-td-sub">
                                  {father.mobileNumber ||
                                    mother.mobileNumber ||
                                    item.studentMobile ||
                                    item.mobileNumber ||
                                    '—'}
                                </td>
                                <td className="sa-td-right">
                                  <button
                                    type="button"
                                    onClick={() => handleOpenStudentDetails(item)}
                                    className="sa-table-view-btn"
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

                <div className="sa-card sa-section-card">
                  <div className="sa-section-header">
                    <h2 className="sa-section-heading">Telecaller Activity</h2>
                    <button
                      type="button"
                      onClick={() => setActiveMenu('telecaller-activity')}
                      className="sa-view-all-btn"
                    >
                      View All &gt;
                    </button>
                  </div>
                  <div className="sa-table-scroll">
                    <table className="sa-dash-table">
                      <thead>
                        <tr>
                          <th>Telecaller Name</th>
                          <th className="sa-th-center">Assigned</th>
                          <th className="sa-th-center">Completed</th>
                          <th className="sa-th-right">Pending</th>
                        </tr>
                      </thead>
                      <tbody>
                        {telecallerPreview.length === 0 ? (
                          <tr>
                            <td colSpan="4" className="sa-td-sub">
                              No telecaller activity available.
                            </td>
                          </tr>
                        ) : (
                          telecallerPreview.map((t) => (
                            <tr key={t.name}>
                              <td className="sa-td-bold">{t.name}</td>
                              <td className="sa-td-center">{t.assigned}</td>
                              <td className="sa-td-center sa-num-green">
                                {t.completed}
                              </td>
                              <td className="sa-td-right sa-num-orange">
                                {t.pending}
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="sa-card sa-section-card">
                  <div className="sa-section-header">
                    <h2 className="sa-section-heading">Admin Accounts</h2>
                    <button
                      type="button"
                      onClick={() => setActiveMenu('admin-accounts')}
                      className="sa-view-all-btn"
                    >
                      View All &gt;
                    </button>
                  </div>
                  <div className="sa-table-scroll">
                    <table className="sa-dash-table">
                      <thead>
                        <tr>
                          <th>Name</th>
                          <th>Account Type</th>
                          <th>Assigned To</th>
                          <th>Status</th>
                          <th className="sa-th-right">Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {adminAccounts.length === 0 ? (
                          <tr>
                            <td colSpan="5" className="sa-td-sub">
                              No admin accounts available.
                            </td>
                          </tr>
                        ) : (
                          adminAccounts.map((acc, idx) => (
                            <tr key={acc.id || acc._id || idx}>
                              <td className="sa-td-bold">{acc.name}</td>
                              <td>
                                <span
                                  className={`sa-type-tag ${
                                    acc.type === 'College Admin'
                                      ? 'college'
                                      : 'consultation'
                                  }`}
                                >
                                  {acc.type}
                                </span>
                              </td>
                              <td className="sa-td-sub">{acc.assigned}</td>
                              <td>
                                <span
                                  className={`sa-status-pill ${getStatusClass(
                                    acc.status
                                  )}`}
                                >
                                  {acc.status}
                                </span>
                              </td>
                              <td className="sa-td-right">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSelectedAccount(acc);
                                    setActiveMenu('account-details');
                                  }}
                                  className="sa-table-view-btn"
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
                </div>

                <div className="sa-card sa-section-card">
                  <div className="sa-section-header">
                    <h2 className="sa-section-heading">Follow-up Summary</h2>
                  </div>
                  <div className="sa-summary-list">
                    {followupSummary.map((item) => (
                      <div key={item.label} className="sa-summary-item">
                        <span className="sa-summary-label">{item.label}</span>
                        <span
                          className={`sa-summary-badge tone-${item.tone}`}
                        >
                          {item.count}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </>
          )}

          {activeMenu === 'all-leads' && (
            <AllLeadsPage
              onViewStudentDetails={handleOpenStudentDetails}
              currentUserRole="Super Admin"
            />
          )}
          {activeMenu === 'registration-leads' && (
            <RegistrationLeadsPage currentUserRole="Super Admin" />
          )}
          {activeMenu === 'student-lead-details' && (
            <StudentLeadDetailsPage
              student={selectedStudentLead}
              currentUserRole="Super Admin"
              onBack={() => setActiveMenu('registration-leads')}
            />
          )}
          {activeMenu === 'admin-accounts' && (
            <AdminAccountsPage
              accountsList={adminAccounts}
              onUpdateAccount={(updatedAcc) => {
                const getKey = (item) =>
                  item._id || item.id || item.email || item.name;
                setAdminAccounts((prev) =>
                  prev.map((item) =>
                    getKey(item) === getKey(updatedAcc)
                      ? { ...item, ...updatedAcc }
                      : item
                  )
                );
              }}
              setActivePage={(page) => setActiveMenu(page)}
              onViewDetails={(acc) => {
                setSelectedAccount(acc);
                setActiveMenu('account-details');
              }}
            />
          )}
          {activeMenu === 'create-account' && (
            <CreateAdminAccountPage
              onBack={() => setActiveMenu('admin-accounts')}
              onAccountCreated={(newAccount) => {
                setAdminAccounts((prev) => [newAccount, ...prev]);
                setSelectedAccount(newAccount);
                setActiveMenu('account-details');
              }}
            />
          )}
          {activeMenu === 'account-details' && (
            <AdminAccountDetailsPage
              account={selectedAccount}
              onBack={() => setActiveMenu('admin-accounts')}
              onEdit={() => setActiveMenu('create-account')}
            />
          )}
          {activeMenu === 'telecaller-activity' && <TelecallerActivityPage />}
          {activeMenu === 'follow-up-results' && <FollowUpResultsPage />}
          {activeMenu === 'college-requests' && <CollegeRequestsPage />}
          
        </main>
      </div>

      {securityModalMode && (
        <AdminAccountSecurityModal
          mode={securityModalMode}
          user={user}
          onClose={() => setSecurityModalMode(null)}
          onMobileUpdated={(updated) => {
            markSecurityCredentialsUpdated();
            if (typeof setUser === 'function') {
              setUser((prev) => ({ ...(prev || {}), ...(updated || {}) }));
            }
          }}
          onPasswordChangedLogout={async () => {
            markSecurityCredentialsUpdated();
            setSecurityModalMode(null);
            if (typeof onLogout === 'function') {
              await onLogout();
            }
          }}
        />
      )}
    </div>
  );
}