import React, { useEffect, useState } from 'react';
import './SuperAdmin.css';
import AllLeadsPage from './AllLeadsPage';
import AdminAccountsPage from './AdminAccountsPage';
import CreateAdminAccountPage from './CreateAdminAccountPage';
import AdminAccountDetailsPage from './AdminAccountDetailsPage';
import StudentLeadDetailsPage from './StudentLeadDetailsPage';
import RegistrationLeadsPage, {
  getRegistrationLeads,
  subscribeRegistrationLeads,
} from './RegistrationLeadsPage';
import TelecallerActivityPage from './TelecallerActivityPage';
import FollowUpResultsPage from './FollowUpResultsPage';
import { superAdminApi } from '../../services/apiClient';

const MOCK_METRICS = {
  totalLeads: '1,248',
  adminAccounts: '24',
  pendingFollowups: '36',
  callsCompleted: '892',
};

const MOCK_RECENT_LEADS = [
  { id: 'AP-1001', name: 'Arun Kumar', college: 'ABC Engineering College', course: 'B.E. CSE', tenth: 85, twelfth: 88, status: 'Pending' },
  { id: 'AP-1002', name: 'Priya S', college: 'XYZ Arts & Science College', course: 'B.Sc. CS', tenth: 78, twelfth: 82, status: 'Accepted' },
  { id: 'AP-1003', name: 'Vignesh R', college: 'LMN Engineering College', course: 'B.E. ECE', tenth: 92, twelfth: 90, status: 'Rejected' },
  { id: 'AP-1004', name: 'Kavya M', college: 'ABC Engineering College', course: 'B.E. AI & DS', tenth: 88, twelfth: 91, status: 'Pending' },
  { id: 'AP-1005', name: 'Dinesh K', college: 'PQR Polytechnic', course: 'Diploma (ME)', tenth: 80, twelfth: '-', status: 'Pending' },
];

const MOCK_TELECALLERS = [
  { name: 'Keerthana', assigned: 48, completed: 36, pending: 12 },
  { name: 'Manikandan', assigned: 52, completed: 40, pending: 12 },
  { name: 'Divya', assigned: 46, completed: 34, pending: 12 },
  { name: 'Suresh', assigned: 38, completed: 28, pending: 10 },
  { name: 'Hari', assigned: 44, completed: 30, pending: 14 },
];

const MOCK_FOLLOWUP_SUMMARY = [
  { label: 'Follow-up Today', count: 18, tone: 'blue' },
  { label: 'Follow-up This Week', count: 64, tone: 'sky' },
  { label: 'Converted', count: 27, tone: 'green' },
  { label: 'Not Interested', count: 12, tone: 'red' },
  { label: 'Call Later', count: 21, tone: 'amber' },
  { label: 'Pending Verification', count: 9, tone: 'indigo' },
];

export default function SuperAdminDashboard({ onLogout }) {
  const [activeMenu, setActiveMenu] = useState('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [adminAccounts, setAdminAccounts] = useState([]);
  const [selectedAccount, setSelectedAccount] = useState(null);
  const [selectedStudentLead, setSelectedStudentLead] = useState(null);
  const [registrationLeadsList, setRegistrationLeadsList] = useState(() =>
    getRegistrationLeads()
  );

  useEffect(() => {
    setRegistrationLeadsList(getRegistrationLeads());
    return subscribeRegistrationLeads(setRegistrationLeadsList);
  }, []);

  useEffect(() => {
    let active = true;
    superAdminApi
      .listAdmins()
      .then((list) => {
        if (active && Array.isArray(list)) {
          setAdminAccounts(list);
        }
      })
      .catch(() => {
        // Ignore auth/network errors here; AdminAccountsPage handles display
      });
    return () => {
      active = false;
    };
  }, []);

  const menuItems = [
    { id: 'dashboard', label: 'Dashboard' },
    { id: 'all-leads', label: 'All Leads' },
    { id: 'registration-leads', label: 'Registration Leads' },
    { id: 'admin-accounts', label: 'Admin Accounts' },
    { id: 'telecaller-activity', label: 'Telecaller Activity' },
    { id: 'follow-up-results', label: 'Follow-up Results' },
  ];

  const getStatusClass = (status) => {
    switch (status) {
      case 'Accepted':
      case 'Active':
        return 'accepted';
      case 'Rejected':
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
                (item.id === 'all-leads' && activeMenu === 'student-lead-details') ||
                (item.id === 'admin-accounts' &&
                  (activeMenu === 'create-account' || activeMenu === 'account-details'));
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
          <p className="sa-role-desc">Full access to view all leads and manage accounts.</p>
        </div>
      </aside>

      {/* ================= RIGHT MAIN WORKSPACE ================= */}
      <div className="sa-main">
        {/* Top Header */}
        <header className="sa-header">
          <button
            type="button"
            className="sa-mobile-toggle-btn"
            onClick={() => setSidebarOpen(!sidebarOpen)}
            aria-label="Toggle Menu"
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <line x1="3" y1="12" x2="21" y2="12"></line>
              <line x1="3" y1="6" x2="21" y2="6"></line>
              <line x1="3" y1="18" x2="21" y2="18"></line>
            </svg>
          </button>

          <div className="sa-header-right">
            <div className="sa-profile-pill">
              <div className="sa-profile-avatar">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
                  <circle cx="12" cy="7" r="4" />
                </svg>
              </div>
              <div className="sa-profile-text">
                <p className="sa-profile-name">Super Admin</p>
                <p className="sa-profile-role">Administrator</p>
              </div>
            </div>

            <button
              type="button"
              onClick={onLogout}
              className="sa-logout-btn"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                <polyline points="16 17 21 12 16 7" />
                <line x1="21" x2="9" y1="12" y2="12" />
              </svg>
              <span>Logout</span>
            </button>
          </div>
        </header>

        {/* Dynamic Main Body Area */}
        <main className="sa-body">
          {activeMenu === 'dashboard' && (
            <>
              <div className="dashboard-header-box">
                <h1 className="sa-page-title">Dashboard</h1>
                <p className="sa-page-sub">Admizan Panel / Super Admin / Dashboard</p>
              </div>

              {/* 4 Metric Summary Cards */}
              <div className="sa-metrics-grid">
                <div className="sa-metric-card">
                  <div>
                    <p className="sa-metric-name">Total Leads</p>
                    <h3 className="sa-metric-count metric-blue">{MOCK_METRICS.totalLeads}</h3>
                  </div>
                  <div className="sa-metric-icon-box icon-blue">
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                      <circle cx="9" cy="7" r="4" />
                      <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
                      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                    </svg>
                  </div>
                </div>

                <div className="sa-metric-card">
                  <div>
                    <p className="sa-metric-name">Admin Accounts</p>
                    <h3 className="sa-metric-count metric-green">{MOCK_METRICS.adminAccounts}</h3>
                  </div>
                  <div className="sa-metric-icon-box icon-green">
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                      <circle cx="9" cy="7" r="4" />
                      <polyline points="16 11 18 13 22 9" />
                    </svg>
                  </div>
                </div>

                <div className="sa-metric-card">
                  <div>
                    <p className="sa-metric-name">Pending Follow-ups</p>
                    <h3 className="sa-metric-count metric-amber">{MOCK_METRICS.pendingFollowups}</h3>
                  </div>
                  <div className="sa-metric-icon-box icon-amber">
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <circle cx="12" cy="12" r="10" />
                      <polyline points="12 6 12 12 16 14" />
                    </svg>
                  </div>
                </div>

                <div className="sa-metric-card">
                  <div>
                    <p className="sa-metric-name">Calls Completed</p>
                    <h3 className="sa-metric-count metric-purple">{MOCK_METRICS.callsCompleted}</h3>
                  </div>
                  <div className="sa-metric-icon-box icon-purple">
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <polyline points="23 6 13.5 15.5 8.5 10.5 1 18" />
                      <polyline points="17 6 23 6 23 12" />
                    </svg>
                  </div>
                </div>
              </div>

              {/* Vertical Stack Layout */}
              <div className="sa-dashboard-grid">
                {/* 1. Recent Leads */}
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
                        {MOCK_RECENT_LEADS.map((lead) => (
                          <tr key={lead.id}>
                            <td className="sa-td-bold">{lead.id}</td>
                            <td className="sa-td-semi">{lead.name}</td>
                            <td className="sa-td-sub">{lead.college}</td>
                            <td>{lead.course}</td>
                            <td>
                              <span className={`sa-status-pill ${getStatusClass(lead.status)}`}>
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
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* 2. Registration Leads (Student + Parent Details) */}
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
                        {dashboardRegistrationLeads.map((item) => {
                          const father = item.family?.father || {};
                          const mother = item.family?.mother || {};
                          return (
                            <tr key={item.studentId || item.id}>
                              <td className="sa-td-bold">{item.studentId || item.id}</td>
                              <td className="sa-td-semi">{item.fullName || '—'}</td>
                              <td className="sa-td-sub">{father.fullName || '—'}</td>
                              <td>{mother.fullName || '—'}</td>
                              <td className="sa-td-sub">
                                {father.mobileNumber || mother.mobileNumber || item.mobileNumber || '—'}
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
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* 3. Telecaller Activity */}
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
                        {MOCK_TELECALLERS.map((t) => (
                          <tr key={t.name}>
                            <td className="sa-td-bold">{t.name}</td>
                            <td className="sa-td-center">{t.assigned}</td>
                            <td className="sa-td-center sa-num-green">{t.completed}</td>
                            <td className="sa-td-right sa-num-orange">{t.pending}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* 4. Admin Accounts Preview */}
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
                        {adminAccounts.map((acc, idx) => (
                          <tr key={acc.id || idx}>
                            <td className="sa-td-bold">{acc.name}</td>
                            <td>
                              <span
                                className={`sa-type-tag ${
                                  acc.type === 'College Admin' ? 'college' : 'consultation'
                                }`}
                              >
                                {acc.type}
                              </span>
                            </td>
                            <td className="sa-td-sub">{acc.assigned}</td>
                            <td>
                              <span className={`sa-status-pill ${getStatusClass(acc.status)}`}>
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
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* 5. Follow-up Summary */}
                <div className="sa-card sa-section-card">
                  <div className="sa-section-header">
                    <h2 className="sa-section-heading">Follow-up Summary</h2>
                  </div>
                  <div className="sa-summary-list">
                    {MOCK_FOLLOWUP_SUMMARY.map((item) => (
                      <div key={item.label} className="sa-summary-item">
                        <span className="sa-summary-label">{item.label}</span>
                        <span className={`sa-summary-badge tone-${item.tone}`}>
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

          {activeMenu === 'reports' && (
            <div className="sa-card sa-reports-card">
              <h2 className="sa-card-title">Reports &amp; Analytics</h2>
              <p className="sa-reports-desc">
                Consolidated admission reports and export features will load here.
              </p>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}