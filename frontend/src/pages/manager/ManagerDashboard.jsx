import React, { useState, useEffect, useRef } from 'react';
import './ManagerDashboard.css';
import CreateTelecallerPage from './CreateTelecallerPage';
import ManageTelecallersPage from './ManageTelecallersPage';
import AllLeadsPage from './AllLeadsPage';
import AssignLeadsPage from './AssignLeadsPage';
import FollowUpsPage from './FollowUpsPage';
import CallActivityPage from './CallActivityPage';
import RegistrationLeadsPage from '../superadmin/RegistrationLeadsPage';
import { useAuth } from '../../context/AuthContext';
import { managerAdminApi } from '../../services/managerAdminApi';

const MOCK_METRICS = {
  totalTelecallers: 8,
  assignedLeads: 448,
  followupsToday: 36,
  callsCompleted: 286,
};

const MOCK_RECENT_LEADS = [
  { id: 'AP-1001', name: 'Arun Kumar', college: 'ABC Engineering College', course: 'B.E. CSE', tenth: 85, twelfth: 88, status: 'Pending', assignedTo: 'Keerthana' },
  { id: 'AP-1002', name: 'Priya S', college: 'XYZ Arts & Science College', course: 'B.Sc. CS', tenth: 78, twelfth: 82, status: 'In Progress', assignedTo: 'Manikandan' },
  { id: 'AP-1003', name: 'Vignesh R', college: 'LMN Engineering College', course: 'B.E. ECE', tenth: 92, twelfth: 90, status: 'Accepted', assignedTo: 'Divya' },
  { id: 'AP-1004', name: 'Kavya M', college: 'ABC Engineering College', course: 'B.E. AI & DS', tenth: 88, twelfth: 91, status: 'Pending', assignedTo: 'Suresh' },
  { id: 'AP-1005', name: 'Dinesh K', college: 'PQR Polytechnic College', course: 'Diploma (ME)', tenth: 80, twelfth: 84, status: 'Rejected', assignedTo: 'Hari' },
];

const MOCK_TELECALLERS_ACTIVITY = [
  { name: 'Keerthana', assigned: 80, completed: 62, pending: 18, status: 'Active' },
  { name: 'Manikandan', assigned: 72, completed: 54, pending: 18, status: 'Active' },
  { name: 'Divya', assigned: 64, completed: 48, pending: 16, status: 'Active' },
  { name: 'Suresh', assigned: 58, completed: 41, pending: 17, status: 'Inactive' },
  { name: 'Hari', assigned: 52, completed: 36, pending: 16, status: 'Active' },
];

const MOCK_FOLLOWUP_SUMMARY = [
  { label: 'Follow-ups Today', count: 36, tone: 'blue' },
  { label: 'Completed', count: 24, tone: 'green' },
  { label: 'Pending', count: 12, tone: 'amber' },
  { label: 'Call Later', count: 8, tone: 'purple' },
  { label: 'Not Interested', count: 6, tone: 'red' },
];

export default function ManagerDashboard({ onLogout }) {
  const [activeMenu, setActiveMenu] = useState('m-dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [metrics, setMetrics] = useState(MOCK_METRICS);
  const [leads, setLeads] = useState(MOCK_RECENT_LEADS);
  const [telecallers, setTelecallers] = useState(MOCK_TELECALLERS_ACTIVITY);
  const [followupSummary, setFollowupSummary] = useState(MOCK_FOLLOWUP_SUMMARY);
  const authBlockedRef = useRef(false);
  const { user } = useAuth();

  useEffect(() => {
    if (user?.isDummy || user?.isDefaultFallback || authBlockedRef.current) {
      return;
    }

    let active = true;

    async function loadManagerDashboardData() {
      try {
        const [dashRes, tcRes, assignedRes, unassignedRes] = await Promise.allSettled([
          managerAdminApi.getDashboard(),
          managerAdminApi.getTelecallers(),
          managerAdminApi.getAssignedLeads(),
          managerAdminApi.getUnassignedLeads(),
        ]);

        if (!active) return;

        const has401 = [dashRes, tcRes, assignedRes, unassignedRes].some(
          (r) =>
            r.status === 'rejected' &&
            (r.reason?.status === 401 || r.reason?.response?.status === 401)
        );
        if (has401) {
          authBlockedRef.current = true;
          return;
        }

        // 1. Dashboard Summary Metrics & Follow-up Summary
        if (dashRes.status === 'fulfilled' && dashRes.value) {
          const d = dashRes.value?.data ?? dashRes.value;
          setMetrics((prev) => ({
            totalTelecallers: d.totalTelecallers ?? d.telecallersCount ?? prev.totalTelecallers,
            assignedLeads: d.assignedLeads ?? d.assignedLeadsCount ?? prev.assignedLeads,
            followupsToday: d.followupsToday ?? d.todayFollowUps ?? prev.followupsToday,
            callsCompleted: d.callsCompleted ?? d.completedCalls ?? prev.callsCompleted,
          }));

          if (d.followupSummary || d.followUpSummary) {
            const fs = d.followupSummary || d.followUpSummary;
            if (Array.isArray(fs) && fs.length > 0) {
              setFollowupSummary(fs);
            } else if (typeof fs === 'object') {
              setFollowupSummary([
                { label: 'Follow-ups Today', count: fs.today ?? fs.total ?? 0, tone: 'blue' },
                { label: 'Completed', count: fs.completed ?? 0, tone: 'green' },
                { label: 'Pending', count: fs.pending ?? 0, tone: 'amber' },
                { label: 'Call Later', count: fs.callLater ?? fs.rescheduled ?? 0, tone: 'purple' },
                { label: 'Not Interested', count: fs.notInterested ?? 0, tone: 'red' },
              ]);
            }
          }
        }

        // 2. Telecaller Activity Table
        if (tcRes.status === 'fulfilled' && tcRes.value) {
          const tcList = Array.isArray(tcRes.value)
            ? tcRes.value
            : tcRes.value?.telecallers || tcRes.value?.data || [];
          if (tcList.length > 0) {
            setTelecallers(
              tcList.map((tc) => {
                const assigned = tc.assignedLeads ?? tc.assignedCount ?? 0;
                const completed = tc.completedCalls ?? tc.completed ?? 0;
                const pending = tc.pendingCalls ?? tc.pending ?? Math.max(0, assigned - completed);
                return {
                  name: tc.fullName || tc.name || 'Telecaller',
                  assigned,
                  completed,
                  pending,
                  status: tc.status || (tc.isActive === false ? 'Inactive' : 'Active'),
                };
              })
            );
          }
        }

        // 3. Recent Leads Table (Merged Assigned + Unassigned)
        const assignedList =
          assignedRes.status === 'fulfilled'
            ? Array.isArray(assignedRes.value)
              ? assignedRes.value
              : assignedRes.value?.leads || assignedRes.value?.data || []
            : [];
        const unassignedList =
          unassignedRes.status === 'fulfilled'
            ? Array.isArray(unassignedRes.value)
              ? unassignedRes.value
              : unassignedRes.value?.leads || unassignedRes.value?.data || []
            : [];

        const mergedLeads = [...unassignedList, ...assignedList];
        if (mergedLeads.length > 0) {
          setLeads(
            mergedLeads.slice(0, 5).map((l, idx) => {
              const rawCourse = Array.isArray(l.interestedCourses)
                ? l.interestedCourses.join(', ')
                : l.interestedCourses || l.selectedCourse || l.course || '-';

              return {
                id: l.personalId || l.id || l._id || `AP-${1001 + idx}`,
                name: l.student?.name || l.name || 'Student',
                college: l.interestedCollege || l.selectedCollege || l.college || '-',
                course: rawCourse,
                tenth: l.student?.tenthPercentage ?? l.tenthPercentage ?? l.tenth ?? 0,
                twelfth: l.student?.twelfthPercentage ?? l.twelfthPercentage ?? l.twelfth ?? 0,
                status: l.status || 'Pending',
                assignedTo:
                  l.assignedTelecaller?.fullName ||
                  l.assignedTelecaller?.name ||
                  l.assignedTo ||
                  'Unassigned',
              };
            })
          );
        }
      } catch {
        // Keep initial mock data when backend session is unavailable
      }
    }

    loadManagerDashboardData();
    return () => {
      active = false;
    };
  }, [activeMenu, user]);

  const menuItems = [
    { id: 'm-dashboard', label: 'Dashboard' },
    { id: 'm-create-telecaller', label: 'Create Telecaller' },
    { id: 'm-manage-telecallers', label: 'Manage Telecallers' },
    { id: 'm-all-leads', label: 'All Leads' },
    { id: 'm-registration-leads', label: 'Registration Leads' },
    { id: 'm-assign-leads', label: 'Assign Leads' },
    { id: 'm-follow-ups', label: 'Follow-ups' },
    { id: 'm-call-activity', label: 'Call Activity' },
  ];

  const getStatusClass = (status) => {
    switch (status) {
      case 'In Progress':
        return 'in-progress';
      case 'Accepted':
        return 'accepted';
      case 'Rejected':
        return 'rejected';
      default:
        return 'pending';
    }
  };

  return (
    <div className="md-container">
      {/* Sidebar with Mobile Slide-in Drawer support */}
      <aside className={`md-sidebar ${sidebarOpen ? 'mobile-open' : ''}`}>
        <div>
          <div className="md-sidebar-header">
            <div className="md-logo-badge">
              <img
                src="/brand_logo.png"
                alt="Admizan Logo"
                className="sa-logo-img"
              />
            </div>
            <div>
              <h2 className="sa-sidebar-title">Admizan Panel</h2>
              <p className="sa-sidebar-sub">Manager Admin</p>
            </div>
          </div>

          <p className="md-menu-label">MAIN MENU</p>
          <nav className="md-nav">
            {menuItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveMenu(item.id);
                  setSidebarOpen(false);
                }}
                className={`md-nav-btn ${activeMenu === item.id ? 'active' : ''}`}
              >
                <span>{item.label}</span>
              </button>
            ))}
          </nav>
        </div>

        <div className="md-role-card">
          <p className="md-role-title">Manager Admin Access</p>
          <p className="md-role-desc">
            Central operational controller to allocate leads and manage telecallers.
          </p>
        </div>
      </aside>

      {/* Main Content Workspace */}
      <div className="md-main">
        {/* Top Header with Hamburger Toggle */}
        <header className="md-header">
          <button
            type="button"
            className="md-mobile-toggle-btn"
            onClick={() => setSidebarOpen(!sidebarOpen)}
            aria-label="Toggle Menu"
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <line x1="3" y1="12" x2="21" y2="12"></line>
              <line x1="3" y1="6" x2="21" y2="6"></line>
              <line x1="3" y1="18" x2="21" y2="18"></line>
            </svg>
          </button>

          <div className="md-profile-pill">
            <div className="md-profile-avatar">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
                <circle cx="12" cy="7" r="4" />
              </svg>
            </div>
            <div>
              <p className="md-profile-name">Manager Admin</p>
              <p className="md-profile-role">Operations Head</p>
            </div>
          </div>

          <button type="button" onClick={onLogout} className="md-logout-btn">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <polyline points="16 17 21 12 16 7" />
              <line x1="21" x2="9" y1="12" y2="12" />
            </svg>
            <span>Logout</span>
          </button>
        </header>

        <main className="md-body">
          {/* VIEW 1: DASHBOARD */}
          {activeMenu === 'm-dashboard' && (
            <>
              <div>
                <h1 className="md-title">Dashboard</h1>
                <p className="md-breadcrumb">Admizan Panel / Manager Admin / Dashboard</p>
              </div>

              {/* 4 Metrics Cards */}
              <div className="md-metrics-grid">
                <div className="md-metric-card">
                  <div>
                    <p className="md-metric-label">Total Telecallers</p>
                    <h3 className="md-metric-val metric-blue">{metrics.totalTelecallers}</h3>
                  </div>
                  <div className="md-metric-icon icon-blue">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                      <circle cx="9" cy="7" r="4" />
                      <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
                      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                    </svg>
                  </div>
                </div>

                <div className="md-metric-card">
                  <div>
                    <p className="md-metric-label">Assigned Leads</p>
                    <h3 className="md-metric-val metric-green">{metrics.assignedLeads}</h3>
                  </div>
                  <div className="md-metric-icon icon-green">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
                    </svg>
                  </div>
                </div>

                <div className="md-metric-card">
                  <div>
                    <p className="md-metric-label">Follow-ups Today</p>
                    <h3 className="md-metric-val metric-amber">{metrics.followupsToday}</h3>
                  </div>
                  <div className="md-metric-icon icon-amber">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <circle cx="12" cy="12" r="10" />
                      <polyline points="12 6 12 12 16 14" />
                    </svg>
                  </div>
                </div>

                <div className="md-metric-card">
                  <div>
                    <p className="md-metric-label">Calls Completed</p>
                    <h3 className="md-metric-val metric-purple">{metrics.callsCompleted}</h3>
                  </div>
                  <div className="md-metric-icon icon-purple">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <polyline points="23 6 13.5 15.5 8.5 10.5 1 18" />
                      <polyline points="17 6 23 6 23 12" />
                    </svg>
                  </div>
                </div>
              </div>

              {/* Vertical Stack Layout: Recent Leads, Telecaller Activity & Follow-up Summary */}
              <div className="md-dashboard-layout">
                {/* 1. Recent Leads */}
                <div className="md-card">
                  <div className="md-card-header">
                    <h2 className="md-card-title">Recent Leads</h2>
                    <button
                      type="button"
                      onClick={() => setActiveMenu('m-all-leads')}
                      className="md-card-action"
                    >
                      View All &gt;
                    </button>
                  </div>
                  <div className="md-table-wrapper">
                    <table className="md-table">
                      <thead>
                        <tr>
                          <th className="md-th-lead-id">Lead ID</th>
                          <th>Student Name</th>
                          <th>College</th>
                          <th>Course</th>
                          <th>Status</th>
                          <th className="md-th-right">Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {leads.map((lead) => (
                          <tr key={lead.id}>
                            <td className="md-td-lead-id">{lead.id}</td>
                            <td className="md-td-name">{lead.name}</td>
                            <td className="md-td-muted">{lead.college}</td>
                            <td className="md-td-course">{lead.course}</td>
                            <td>
                              <span className={`md-badge ${getStatusClass(lead.status)}`}>
                                {lead.status}
                              </span>
                            </td>
                            <td className="md-td-right">
                              <button
                                type="button"
                                onClick={() => setActiveMenu('m-assign-leads')}
                                className="md-assign-btn"
                              >
                                Assign
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* 2. Telecaller Activity */}
                <div className="md-card">
                  <div className="md-card-header">
                    <h2 className="md-card-title">Telecaller Activity</h2>
                    <button
                      type="button"
                      onClick={() => setActiveMenu('m-manage-telecallers')}
                      className="md-card-action"
                    >
                      View All &gt;
                    </button>
                  </div>
                  <div className="md-table-wrapper">
                    <table className="md-table">
                      <thead>
                        <tr>
                          <th className="md-th-tc-name">Name</th>
                          <th className="md-th-center">Assigned</th>
                          <th className="md-th-center">Done</th>
                          <th className="md-th-right">Pending</th>
                        </tr>
                      </thead>
                      <tbody>
                        {telecallers.map((t, idx) => (
                          <tr key={idx}>
                            <td className="md-td-tc-name">{t.name}</td>
                            <td className="md-td-assigned">{t.assigned}</td>
                            <td className="md-td-done">{t.completed}</td>
                            <td className="md-td-pending">{t.pending}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* 3. Follow-up Summary */}
                <div className="md-card">
                  <div className="md-card-header">
                    <h2 className="md-card-title">Follow-up Summary</h2>
                  </div>
                  <div className="md-summary-scroll-box">
                    {followupSummary.map((item, i) => (
                      <div key={i} className="md-summary-row">
                        <span>{item.label}</span>
                        <span className={`md-summary-count tone-${item.tone}`}>
                          {item.count}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </>
          )}

          {/* VIEW 2: CREATE TELECALLER */}
          {activeMenu === 'm-create-telecaller' && <CreateTelecallerPage />}

          {/* VIEW 3: MANAGE TELECALLERS */}
          {activeMenu === 'm-manage-telecallers' && (
            <ManageTelecallersPage onNavigateCreate={() => setActiveMenu('m-create-telecaller')} />
          )}

          {/* VIEW 4: ALL LEADS */}
          {activeMenu === 'm-all-leads' && <AllLeadsPage />}

          {/* VIEW 4B: REGISTRATION LEADS */}
          {activeMenu === 'm-registration-leads' && (
            <RegistrationLeadsPage currentUserRole="Manager Admin" />
          )}

          {/* VIEW 5: ASSIGN LEADS */}
          {activeMenu === 'm-assign-leads' && <AssignLeadsPage />}

          {/* VIEW 6: FOLLOW-UPS */}
          {activeMenu === 'm-follow-ups' && <FollowUpsPage />}

          {/* VIEW 7: CALL ACTIVITY */}
          {activeMenu === 'm-call-activity' && <CallActivityPage />}

          {/* FALLBACK */}
          {activeMenu !== 'm-dashboard' &&
            activeMenu !== 'm-create-telecaller' &&
            activeMenu !== 'm-manage-telecallers' &&
            activeMenu !== 'm-all-leads' &&
            activeMenu !== 'm-registration-leads' &&
            activeMenu !== 'm-assign-leads' &&
            activeMenu !== 'm-follow-ups' &&
            activeMenu !== 'm-call-activity' && (
              <div className="md-card md-fallback-card">
                <h2 className="md-title md-fallback-title">
                  {activeMenu.replace('m-', '').replace('-', ' ')}
                </h2>
                <p className="md-fallback-desc">
                  This section is ready for backend integration.
                </p>
              </div>
            )}
        </main>
      </div>
    </div>
  );
}