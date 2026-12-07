import React, { useEffect, useState } from 'react';
import './ConsultationDashboard.css';

// Toggle this to false once backend APIs are ready
export const USE_DUMMY_API = true;

export const DUMMY_CONSULTATION_LEADS = [
  {
    id: 'AP-2001',
    name: 'Arun Kumar',
    phone: '9876543210',
    email: 'arun.kumar@gmail.com',
    preferredStream: 'B.E. CSE / AI & DS',
    tenth: '85%',
    twelfth: '88%',
    status: 'Pending',
    recommendedCollege: '',
    sessionDate: '2026-11-28',
    nextFollowUp: '2026-11-29',
    remarks: 'Needs guidance on autonomous vs university colleges',
  },
  {
    id: 'AP-2002',
    name: 'Priya S',
    phone: '9786543211',
    email: 'priya.s@gmail.com',
    preferredStream: 'B.Sc. Computer Science',
    tenth: '78%',
    twelfth: '82%',
    status: 'In Counselling',
    recommendedCollege: 'XYZ Arts & Science College',
    sessionDate: '2026-11-27',
    nextFollowUp: '2026-11-28',
    remarks: 'Parent discussion scheduled today at 4:00 PM',
  },
  {
    id: 'AP-2003',
    name: 'Vignesh R',
    phone: '9123456789',
    email: 'vignesh.r@gmail.com',
    preferredStream: 'B.E. ECE',
    tenth: '92%',
    twelfth: '90%',
    status: 'Recommended',
    recommendedCollege: 'ABC Engineering College',
    sessionDate: '2026-11-26',
    nextFollowUp: '2026-11-30',
    remarks: 'Recommended ABC Engineering College (Merit Quota)',
  },
  {
    id: 'AP-2004',
    name: 'Kavya M',
    phone: '9876501234',
    email: 'kavya.m@gmail.com',
    preferredStream: 'B.Tech IT',
    tenth: '88%',
    twelfth: '91%',
    status: 'Recommended',
    recommendedCollege: 'LMN Engineering College',
    sessionDate: '2026-11-26',
    nextFollowUp: '2026-11-29',
    remarks: 'Shortlisted top 2 colleges and sent recommendation to Manager',
  },
  {
    id: 'AP-2005',
    name: 'Dinesh K',
    phone: '9843216780',
    email: 'dinesh.k@gmail.com',
    preferredStream: 'Diploma (Mechanical)',
    tenth: '80%',
    twelfth: '-',
    status: 'Not Interested',
    recommendedCollege: '-',
    sessionDate: '2026-11-25',
    nextFollowUp: '-',
    remarks: 'Opted for local polytechnic',
  },
  {
    id: 'AP-2006',
    name: 'Divya S',
    phone: '9954321098',
    email: 'divya.s@gmail.com',
    preferredStream: 'B.E. AI & DS',
    tenth: '89%',
    twelfth: '92%',
    status: 'Pending',
    recommendedCollege: '',
    sessionDate: '2026-11-28',
    nextFollowUp: '2026-11-30',
    remarks: 'Awaiting first counselling slot confirmation',
  },
];

// Replace with real backend API endpoints once provided
export const consultationApi = {
  async fetchLeads() {
    if (USE_DUMMY_API) {
      return [...DUMMY_CONSULTATION_LEADS];
    }
    const response = await fetch('/api/consultation/leads');
    if (!response.ok) throw new Error('Failed to fetch consultation leads');
    const json = await response.json();
    return Array.isArray(json) ? json : json.data || [];
  },

  async updateLeadCounselling(leadId, payload) {
    if (USE_DUMMY_API) {
      return { id: leadId, ...payload };
    }
    const response = await fetch(`/api/consultation/leads/${leadId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!response.ok) throw new Error('Failed to update counselling record');
    const json = await response.json();
    return json.data || json;
  },
};

export default function ConsultationDashboard({ onLogout }) {
  const [activeMenu, setActiveMenu] = useState('c-dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [leads, setLeads] = useState(
    USE_DUMMY_API ? DUMMY_CONSULTATION_LEADS : []
  );
  const [loading, setLoading] = useState(!USE_DUMMY_API);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  // Counselling Edit / View Modal State
  const [activeLead, setActiveLead] = useState(null);
  const [editStatus, setEditStatus] = useState('Pending');
  const [editCollege, setEditCollege] = useState('');
  const [editNextFollowUp, setEditNextFollowUp] = useState('');
  const [editRemarks, setEditRemarks] = useState('');

  const menuItems = [
    { id: 'c-dashboard', label: 'Dashboard' },
    { id: 'c-assigned-leads', label: 'Assigned Leads' },
    { id: 'c-counselling', label: 'Counselling Sessions' },
    { id: 'c-follow-ups', label: 'Follow-ups' },
    { id: 'c-recommendations', label: 'Recommendations' },
  ];

  useEffect(() => {
    let active = true;
    setLoading(true);
    consultationApi
      .fetchLeads()
      .then((rows) => {
        if (active) setLeads(rows);
      })
      .catch(() => {
        if (active) setLeads([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const openCounsellingModal = (lead) => {
    setActiveLead(lead);
    setEditStatus(lead.status || 'Pending');
    setEditCollege(lead.recommendedCollege || '');
    setEditNextFollowUp(
      lead.nextFollowUp && lead.nextFollowUp !== '-' ? lead.nextFollowUp : ''
    );
    setEditRemarks(lead.remarks || '');
  };

  const handleSaveCounselling = async (e) => {
    e.preventDefault();
    if (!activeLead) return;

    const updatedFields = {
      status: editStatus,
      recommendedCollege: editCollege.trim() || '-',
      nextFollowUp: editNextFollowUp || '-',
      remarks: editRemarks.trim(),
    };

    try {
      await consultationApi.updateLeadCounselling(activeLead.id, updatedFields);
      setLeads((prev) =>
        prev.map((item) =>
          item.id === activeLead.id ? { ...item, ...updatedFields } : item
        )
      );
      setActiveLead(null);
    } catch {
      alert('Unable to update counselling details.');
    }
  };

  const getStatusClass = (status) => {
    switch (status) {
      case 'In Counselling':
        return 'in-counselling';
      case 'Recommended':
        return 'recommended';
      case 'Not Interested':
        return 'not-interested';
      default:
        return 'pending';
    }
  };

  const totalAssigned = leads.length;
  const counsellingDone = leads.filter(
    (l) => l.status === 'Recommended' || l.status === 'Not Interested'
  ).length;
  const pendingSessions = leads.filter(
    (l) => l.status === 'Pending' || l.status === 'In Counselling'
  ).length;
  const recommendedCount = leads.filter((l) => l.status === 'Recommended').length;
  const notInterestedCount = leads.filter(
    (l) => l.status === 'Not Interested'
  ).length;

  const summaryItems = [
    {
      label: 'Total Assigned for Counselling',
      count: totalAssigned,
      bg: '#dbeafe',
      color: '#1d4ed8',
    },
    {
      label: 'Recommended to Manager',
      count: recommendedCount,
      bg: '#dcfce7',
      color: '#15803d',
    },
    {
      label: 'In Counselling / Follow-up',
      count: pendingSessions,
      bg: '#fef3c7',
      color: '#b45309',
    },
    {
      label: 'Not Interested / Dropped',
      count: notInterestedCount,
      bg: '#fee2e2',
      color: '#b91c1c',
    },
  ];

  const getFilteredLeadsForView = () => {
    let baseList = leads;
    if (activeMenu === 'c-counselling') {
      baseList = leads.filter(
        (l) => l.status === 'Pending' || l.status === 'In Counselling'
      );
    } else if (activeMenu === 'c-follow-ups') {
      baseList = leads.filter((l) => l.nextFollowUp && l.nextFollowUp !== '-');
    } else if (activeMenu === 'c-recommendations') {
      baseList = leads.filter((l) => l.status === 'Recommended');
    }

    return baseList.filter((lead) => {
      const q = searchTerm.trim().toLowerCase();
      const matchesSearch =
        !q ||
        lead.id.toLowerCase().includes(q) ||
        lead.name.toLowerCase().includes(q) ||
        lead.preferredStream.toLowerCase().includes(q) ||
        (lead.recommendedCollege || '').toLowerCase().includes(q);
      const matchesStatus =
        statusFilter === 'All' || lead.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  };

  const visibleLeads = getFilteredLeadsForView();

  const renderLeadsTable = (rows, showExtendedCols = false) => (
    <div className="cd-table-wrapper">
      <table className="cd-table">
        <thead>
          <tr>
            <th style={{ paddingLeft: '24px' }}>Lead ID</th>
            <th>Student Name</th>
            <th>Preferred Stream</th>
            {showExtendedCols && <th>Recommended College</th>}
            <th>10th / 12th</th>
            {showExtendedCols && <th>Next Follow-up</th>}
            <th>Status</th>
            <th style={{ textAlign: 'right', paddingRight: '24px' }}>Action</th>
          </tr>
        </thead>
        <tbody>
          {loading ? (
            <tr>
              <td
                colSpan={showExtendedCols ? 8 : 6}
                className="cd-table-empty"
              >
                Loading leads...
              </td>
            </tr>
          ) : rows.length > 0 ? (
            rows.map((lead) => (
              <tr key={lead.id}>
                <td className="cd-id-cell">{lead.id}</td>
                <td className="cd-name-cell">{lead.name}</td>
                <td className="cd-stream-cell">{lead.preferredStream}</td>
                {showExtendedCols && (
                  <td className="cd-college-cell">
                    {lead.recommendedCollege || '-'}
                  </td>
                )}
                <td>
                  {lead.tenth} / {lead.twelfth}
                </td>
                {showExtendedCols && <td>{lead.nextFollowUp || '-'}</td>}
                <td>
                  <span className={`cd-badge ${getStatusClass(lead.status)}`}>
                    {lead.status}
                  </span>
                </td>
                <td className="cd-action-cell">
                  <button
                    type="button"
                    onClick={() => openCounsellingModal(lead)}
                    className="cd-action-btn"
                  >
                    Counsel
                  </button>
                </td>
              </tr>
            ))
          ) : (
            <tr>
              <td
                colSpan={showExtendedCols ? 8 : 6}
                className="cd-table-empty"
              >
                No records found for this filter.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );

  return (
    <div className="cd-container">
      {/* Mobile Backdrop Overlay */}
      {sidebarOpen && (
        <div
          className="cd-sidebar-overlay"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* ================= LEFT SIDEBAR ================= */}
      <aside className={`cd-sidebar ${sidebarOpen ? 'mobile-open' : ''}`}>
        <div>
          <div className="cd-sidebar-header">
            <div className="cd-sidebar-brand">
              <div className="cd-logo-badge">
                <img
                  src="/brand_logo.png"
                  alt="Admizan Logo"
                  className="cd-logo-img"
                />
              </div>
              <div>
                <h2 className="cd-sidebar-title">Admizan Panel</h2>
                <p className="cd-sidebar-sub">Consultation Admin</p>
              </div>
            </div>

            <button
              type="button"
              className="cd-drawer-close-btn"
              onClick={() => setSidebarOpen(false)}
              aria-label="Close Menu"
            >
              ✕
            </button>
          </div>

          <p className="cd-menu-label">MAIN MENU</p>
          <nav className="cd-nav">
            {menuItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveMenu(item.id);
                  setSearchTerm('');
                  setStatusFilter('All');
                  setSidebarOpen(false);
                }}
                className={`cd-nav-btn ${activeMenu === item.id ? 'active' : ''}`}
              >
                <span>{item.label}</span>
              </button>
            ))}
          </nav>
        </div>

        <div className="cd-role-card">
          <p className="cd-role-title">Consultation Admin Access</p>
          <p className="cd-role-desc">
            Counsel assigned students and return college recommendations to Manager Admin.
          </p>
        </div>
      </aside>

      {/* ================= MAIN WORKSPACE ================= */}
      <div className="cd-main">
        {/* Top Header */}
        <header className="cd-header">
          <button
            type="button"
            className="cd-mobile-toggle-btn"
            onClick={() => setSidebarOpen((prev) => !prev)}
            aria-label="Toggle Menu"
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#0f172a" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <line x1="3" y1="12" x2="21" y2="12" />
              <line x1="3" y1="6" x2="21" y2="6" />
              <line x1="3" y1="18" x2="21" y2="18" />
            </svg>
          </button>

          <div className="cd-header-right">
            <div className="cd-profile-pill">
              <div className="cd-profile-avatar">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
                  <circle cx="12" cy="7" r="4" />
                </svg>
              </div>
              <div className="cd-profile-text">
                <p className="cd-profile-name">Consultation Admin</p>
                <p className="cd-profile-role">Student Counsellor</p>
              </div>
            </div>

            <button type="button" onClick={onLogout} className="cd-logout-btn">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                <polyline points="16 17 21 12 16 7" />
                <line x1="21" x2="9" y1="12" y2="12" />
              </svg>
              <span>Logout</span>
            </button>
          </div>
        </header>

        {/* Body */}
        <main className="cd-body">
          {activeMenu === 'c-dashboard' && (
            <>
              <div>
                <h1 className="cd-title">Dashboard</h1>
                <p className="cd-breadcrumb">Admizan Panel / Consultation Admin / Dashboard</p>
              </div>

              {/* 4 Metrics Cards */}
              <div className="cd-metrics-grid">
                <div className="cd-metric-card">
                  <div>
                    <p className="cd-metric-label">Assigned Leads</p>
                    <h3 className="cd-metric-val" style={{ color: '#0066ff' }}>
                      {totalAssigned}
                    </h3>
                  </div>
                  <div className="cd-metric-icon" style={{ backgroundColor: '#eff6ff', color: '#0066ff' }}>
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                      <circle cx="9" cy="7" r="4" />
                      <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
                      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                    </svg>
                  </div>
                </div>

                <div className="cd-metric-card">
                  <div>
                    <p className="cd-metric-label">Counselling Done</p>
                    <h3 className="cd-metric-val" style={{ color: '#10b981' }}>
                      {counsellingDone}
                    </h3>
                  </div>
                  <div className="cd-metric-icon" style={{ backgroundColor: '#ecfdf5', color: '#10b981' }}>
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                      <polyline points="22 4 12 14.01 9 11.01" />
                    </svg>
                  </div>
                </div>

                <div className="cd-metric-card">
                  <div>
                    <p className="cd-metric-label">Pending Sessions</p>
                    <h3 className="cd-metric-val" style={{ color: '#f59e0b' }}>
                      {pendingSessions}
                    </h3>
                  </div>
                  <div className="cd-metric-icon" style={{ backgroundColor: '#fffbeb', color: '#f59e0b' }}>
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <circle cx="12" cy="12" r="10" />
                      <polyline points="12 6 12 12 16 14" />
                    </svg>
                  </div>
                </div>

                <div className="cd-metric-card">
                  <div>
                    <p className="cd-metric-label">Recommended</p>
                    <h3 className="cd-metric-val" style={{ color: '#8b5cf6' }}>
                      {recommendedCount}
                    </h3>
                  </div>
                  <div className="cd-metric-icon" style={{ backgroundColor: '#f5f3ff', color: '#8b5cf6' }}>
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <polyline points="23 6 13.5 15.5 8.5 10.5 1 18" />
                      <polyline points="17 6 23 6 23 12" />
                    </svg>
                  </div>
                </div>
              </div>

              {/* Vertical Stack Sections */}
              <div className="cd-dashboard-stack">
                <div className="cd-card">
                  <div className="cd-card-header">
                    <h2 className="cd-card-title">Recent Counselling Leads</h2>
                    <button
                      type="button"
                      onClick={() => setActiveMenu('c-assigned-leads')}
                      className="cd-card-action"
                    >
                      View All &gt;
                    </button>
                  </div>
                  {renderLeadsTable(leads.slice(0, 5), false)}
                </div>

                <div className="cd-card">
                  <div className="cd-card-header">
                    <h2 className="cd-card-title">Counselling Summary</h2>
                    <button
                      type="button"
                      onClick={() => setActiveMenu('c-recommendations')}
                      className="cd-card-action"
                    >
                      View Recommendations &gt;
                    </button>
                  </div>
                  <div className="cd-summary-box">
                    {summaryItems.map((item, idx) => (
                      <div key={idx} className="cd-summary-row">
                        <span>{item.label}</span>
                        <span
                          className="cd-summary-count"
                          style={{ backgroundColor: item.bg, color: item.color }}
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

          {activeMenu !== 'c-dashboard' && (
            <>
              <div>
                <h1 className="cd-title">
                  {menuItems.find((m) => m.id === activeMenu)?.label}
                </h1>
                <p className="cd-breadcrumb">
                  Admizan Panel / Consultation Admin /{' '}
                  {menuItems.find((m) => m.id === activeMenu)?.label}
                </p>
              </div>

              <div className="cd-filter-bar">
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search by Lead ID, student name, stream, or recommended college..."
                  className="cd-filter-input"
                />

                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="cd-filter-select"
                >
                  <option value="All">All Status</option>
                  <option value="Pending">Pending</option>
                  <option value="In Counselling">In Counselling</option>
                  <option value="Recommended">Recommended</option>
                  <option value="Not Interested">Not Interested</option>
                </select>
              </div>

              <div className="cd-card">
                <div className="cd-card-header">
                  <h2 className="cd-card-title">
                    {menuItems.find((m) => m.id === activeMenu)?.label} ({visibleLeads.length})
                  </h2>
                  <span className="cd-source-tag">
                    {USE_DUMMY_API ? 'Dummy Data (API Ready)' : 'Live API'}
                  </span>
                </div>
                {renderLeadsTable(visibleLeads, true)}
              </div>
            </>
          )}
        </main>
      </div>

      {/* Counselling & Recommendation Modal */}
      {activeLead && (
        <div className="cd-modal-backdrop" onClick={() => setActiveLead(null)}>
          <div className="cd-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="cd-modal-header">
              <div>
                <h3 className="cd-modal-title">
                  {activeLead.name} ({activeLead.id})
                </h3>
                <p className="cd-modal-sub">
                  {activeLead.preferredStream} • 10th: {activeLead.tenth} | 12th: {activeLead.twelfth}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveLead(null)}
                className="cd-modal-close"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveCounselling} className="cd-modal-form">
              <div>
                <label className="cd-field-label">Counselling Outcome / Status *</label>
                <select
                  value={editStatus}
                  onChange={(e) => setEditStatus(e.target.value)}
                  className="cd-field-control"
                >
                  <option value="Pending">Pending</option>
                  <option value="In Counselling">In Counselling</option>
                  <option value="Recommended">Recommended (Return to Manager)</option>
                  <option value="Not Interested">Not Interested</option>
                </select>
              </div>

              <div>
                <label className="cd-field-label">Recommended College</label>
                <input
                  type="text"
                  value={editCollege}
                  onChange={(e) => setEditCollege(e.target.value)}
                  placeholder="Enter recommended college name..."
                  className="cd-field-control"
                />
              </div>

              <div>
                <label className="cd-field-label">Next Follow-up Date</label>
                <input
                  type="date"
                  value={editNextFollowUp}
                  onChange={(e) => setEditNextFollowUp(e.target.value)}
                  className="cd-field-control"
                />
              </div>

              <div>
                <label className="cd-field-label">Counselling Remarks</label>
                <textarea
                  rows="3"
                  value={editRemarks}
                  onChange={(e) => setEditRemarks(e.target.value)}
                  placeholder="Enter student counselling notes & recommendation..."
                  className="cd-field-control cd-textarea"
                />
              </div>

              <div className="cd-modal-footer">
                <button
                  type="button"
                  onClick={() => setActiveLead(null)}
                  className="cd-btn-cancel"
                >
                  Cancel
                </button>
                <button type="submit" className="cd-btn-save">
                  Save &amp; Update
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}