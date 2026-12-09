import React, { useState, useRef, useEffect } from 'react';
import './ManageTelecallers.css';
import CreateTelecallerPage from './CreateTelecallerPage';

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

const WEEK_DAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

const INITIAL_TELECALLERS = [
  { id: 1, name: 'Keerthana', email: 'keerthana@company.com', mobile: '9876543210', username: 'keerthana01', status: 'Active', assignedLeads: 80, createdDate: '2026-10-10' },
  { id: 2, name: 'Manikandan', email: 'manikandan@company.com', mobile: '9786543211', username: 'mani02', status: 'Active', assignedLeads: 72, createdDate: '2026-10-09' },
  { id: 3, name: 'Divya', email: 'divya@company.com', mobile: '9123456789', username: 'divya03', status: 'Active', assignedLeads: 64, createdDate: '2026-10-09' },
  { id: 4, name: 'Suresh', email: 'suresh@company.com', mobile: '9876501234', username: 'suresh04', status: 'Inactive', assignedLeads: 58, createdDate: '2026-10-08' },
  { id: 5, name: 'Hari', email: 'hari@company.com', mobile: '9843216780', username: 'hari05', status: 'Active', assignedLeads: 52, createdDate: '2026-10-08' },
];

export default function ManageTelecallersPage({
  onCreateTelecaller,
  onNavigateCreate,
  onViewTelecaller,
}) {
  const [telecallers, setTelecallers] = useState(INITIAL_TELECALLERS);
  const [openCreateFormLocally, setOpenCreateFormLocally] = useState(false);

  // Full Details View & Edit States
  const [viewingTelecaller, setViewingTelecaller] = useState(null);
  const [editingTelecaller, setEditingTelecaller] = useState(null);

  // Draft Filter States
  const [draftSearch, setDraftSearch] = useState('');
  const [draftStatus, setDraftStatus] = useState('All');
  const [draftDate, setDraftDate] = useState('');

  // Applied Filter States
  const [appliedFilters, setAppliedFilters] = useState({
    search: '',
    status: 'All',
    date: '',
  });

  // Calendar Popover States
  const [showCalendar, setShowCalendar] = useState(false);
  const [viewDate, setViewDate] = useState(new Date(2026, 9, 1));
  const calendarRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (calendarRef.current && !calendarRef.current.contains(event.target)) {
        setShowCalendar(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    const fetchTelecallers = async () => {
      try {
        const res = await fetch('/api/admin/manager/telecallers');
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data) && data.length > 0) {
            setTelecallers(data);
          }
        }
      } catch (err) {
        // Fallback to initial mock data
      }
    };
    fetchTelecallers();
  }, []);

  const toDateKey = (year, month, day) => {
    const m = String(month + 1).padStart(2, '0');
    const d = String(day).padStart(2, '0');
    return `${year}-${m}-${d}`;
  };

  const formatDisplayDate = (dateStr, fallbackText = 'Select Date') => {
    if (!dateStr) return fallbackText;
    const [y, m, d] = dateStr.split('-').map(Number);
    const dateObj = new Date(y, m - 1, d);
    return dateObj.toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  };

  const getInitials = (name) => {
    if (!name) return 'TC';
    const parts = name.trim().split(/\s+/);
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  };

  const handleGoToCreateTelecaller = () => {
    if (typeof onCreateTelecaller === 'function') {
      onCreateTelecaller();
      return;
    }
    if (typeof onNavigateCreate === 'function') {
      onNavigateCreate();
      return;
    }
    setOpenCreateFormLocally(true);
  };

  // View logo click handler
  const handleViewClick = (tc) => {
    setEditingTelecaller(null);
    setViewingTelecaller(tc);
    if (typeof onViewTelecaller === 'function') {
      onViewTelecaller(tc);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Edit logo click handler (loads details for editing / re-changing)
  const handleEditClick = (tc) => {
    if (editingTelecaller && editingTelecaller.id === tc.id) {
      setEditingTelecaller(null);
      return;
    }
    setViewingTelecaller(null);
    setEditingTelecaller({ ...tc });
  };

  const handleSaveEdit = (e) => {
    e.preventDefault();
    if (!editingTelecaller) return;

    setTelecallers((prev) =>
      prev.map((item) =>
        item.id === editingTelecaller.id
          ? {
              ...item,
              name: (editingTelecaller.name || '').trim(),
              email: (editingTelecaller.email || '').trim(),
              mobile: (editingTelecaller.mobile || '').trim(),
              username: (editingTelecaller.username || '').trim(),
              status: editingTelecaller.status || 'Active',
              assignedLeads: Number(editingTelecaller.assignedLeads) || 0,
            }
          : item
      )
    );

    if (viewingTelecaller && viewingTelecaller.id === editingTelecaller.id) {
      setViewingTelecaller({ ...editingTelecaller });
    }

    setEditingTelecaller(null);
  };

  if (openCreateFormLocally) {
    return (
      <div className="mt-container">
        <div>
          <button
            type="button"
            onClick={() => setOpenCreateFormLocally(false)}
            className="mt-back-btn"
          >
            ← Back to Manage Telecallers
          </button>
        </div>
        <CreateTelecallerPage
          onAccountCreated={(createdAcc) => {
            if (createdAcc) {
              setTelecallers((prev) => [
                {
                  id: Date.now(),
                  name: createdAcc.name,
                  email: createdAcc.email,
                  mobile: createdAcc.mobile,
                  username: createdAcc.username,
                  status: createdAcc.status || 'Active',
                  assignedLeads: 0,
                  createdDate: '2026-12-01',
                },
                ...prev,
              ]);
            }
            setOpenCreateFormLocally(false);
          }}
        />
      </div>
    );
  }

  // FULL DETAILS VIEW WHEN VIEW LOGO IS CLICKED
  if (viewingTelecaller) {
    const isActive = (viewingTelecaller.status || 'Active') === 'Active';

    return (
      <div className="mt-container">
        <div className="mt-detail-top">
          <div>
            <button
              type="button"
              onClick={() => setViewingTelecaller(null)}
              className="mt-back-btn"
            >
              ← Back to Manage Telecallers
            </button>
            <h1 className="mt-title">Telecaller Full Details</h1>
            <p className="mt-breadcrumb">
              Admission Panel / Manager Admin / Manage Telecallers / {viewingTelecaller.name}
            </p>
          </div>

          <button
            type="button"
            onClick={() => handleEditClick(viewingTelecaller)}
            className="mt-create-btn"
          >
            Edit Telecaller
          </button>
        </div>

        <div className="mt-detail-card mt-detail-banner">
          <div className="mt-detail-profile">
            <div className="mt-detail-avatar">
              {getInitials(viewingTelecaller.name)}
            </div>
            <div>
              <h2 className="mt-detail-name">{viewingTelecaller.name}</h2>
              <p className="mt-detail-sub">
                Username: <span className="mt-td-user">{viewingTelecaller.username}</span> •
                Joined: {formatDisplayDate(viewingTelecaller.createdDate)}
              </p>
            </div>
          </div>

          <span className={`mt-status-badge ${isActive ? 'active' : 'inactive'}`}>
            {viewingTelecaller.status}
          </span>
        </div>

        <div className="mt-detail-card">
          <h2 className="mt-table-title mt-detail-section-title">
            Account Information
          </h2>
          <div className="mt-detail-grid">
            <div className="mt-detail-field">
              <span className="mt-detail-label">Full Name</span>
              <strong className="mt-detail-value">{viewingTelecaller.name}</strong>
            </div>
            <div className="mt-detail-field">
              <span className="mt-detail-label">Email ID</span>
              <strong className="mt-detail-value">{viewingTelecaller.email}</strong>
            </div>
            <div className="mt-detail-field">
              <span className="mt-detail-label">Mobile Number</span>
              <strong className="mt-detail-value mt-td-mobile">
                {viewingTelecaller.mobile}
              </strong>
            </div>
            <div className="mt-detail-field">
              <span className="mt-detail-label">Username</span>
              <strong className="mt-detail-value mt-td-user">
                {viewingTelecaller.username}
              </strong>
            </div>
            <div className="mt-detail-field">
              <span className="mt-detail-label">Assigned Leads</span>
              <strong className="mt-detail-value">{viewingTelecaller.assignedLeads}</strong>
            </div>
            <div className="mt-detail-field">
              <span className="mt-detail-label">Created Date</span>
              <strong className="mt-detail-value">
                {formatDisplayDate(viewingTelecaller.createdDate)}
              </strong>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const year = viewDate.getFullYear();
  const month = viewDate.getMonth();
  const firstDayIndex = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const calendarCells = [];
  for (let i = 0; i < firstDayIndex; i++) {
    calendarCells.push(null);
  }
  for (let day = 1; day <= daysInMonth; day++) {
    calendarCells.push(day);
  }

  const handleDateClick = (day) => {
    if (!day) return;
    setDraftDate(toDateKey(year, month, day));
  };

  const handleSelectToday = () => {
    const now = new Date();
    const todayKey = toDateKey(now.getFullYear(), now.getMonth(), now.getDate());
    setViewDate(new Date(now.getFullYear(), now.getMonth(), 1));
    setDraftDate(todayKey);
  };

  const handleApplyFilters = () => {
    setAppliedFilters({
      search: draftSearch.trim(),
      status: draftStatus,
      date: draftDate,
    });
    setShowCalendar(false);
  };

  const handleResetFilters = () => {
    setDraftSearch('');
    setDraftStatus('All');
    setDraftDate('');
    setAppliedFilters({
      search: '',
      status: 'All',
      date: '',
    });
    setShowCalendar(false);
  };

  const handleDelete = (id, name) => {
    if (window.confirm(`Are you sure you want to delete ${name}?`)) {
      setTelecallers((prev) => prev.filter((item) => item.id !== id));
      if (editingTelecaller?.id === id) {
        setEditingTelecaller(null);
      }
    }
  };

  const filteredTelecallers = telecallers.filter((tc) => {
    const query = appliedFilters.search.toLowerCase();
    const matchesSearch =
      !query ||
      tc.name.toLowerCase().includes(query) ||
      tc.email.toLowerCase().includes(query) ||
      tc.username.toLowerCase().includes(query);

    const matchesStatus =
      appliedFilters.status === 'All' || tc.status === appliedFilters.status;

    const matchesDate =
      !appliedFilters.date || tc.createdDate === appliedFilters.date;

    return matchesSearch && matchesStatus && matchesDate;
  });

  const today = new Date();
  const todayKey = toDateKey(today.getFullYear(), today.getMonth(), today.getDate());

  return (
    <div className="mt-container">
      {/* Top Title Row & + Create Telecaller CTA */}
      <div className="mt-top-header">
        <div>
          <h1 className="mt-title">Manage Telecallers</h1>
          <p className="mt-breadcrumb">Admizan Panel / Manager Admin / Manage Telecallers</p>
        </div>

        <button
          type="button"
          onClick={handleGoToCreateTelecaller}
          className="mt-create-btn"
        >
          <span className="mt-plus-icon">+</span>
          <span>Create Telecaller</span>
        </button>
      </div>

      {/* Filter Bar */}
      <div className="mt-filter-bar">
        <div className="mt-search-box">
          <svg className="mt-search-icon" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="11" cy="11" r="8" />
            <path d="m21 21-4.3-4.3" />
          </svg>
          <input
            type="text"
            value={draftSearch}
            onChange={(e) => setDraftSearch(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleApplyFilters();
            }}
            placeholder="Search by name, email or username..."
            className="mt-search-input"
          />
        </div>

        <div className="mt-filter-group">
          <span className="mt-filter-label">Status</span>
          <select
            value={draftStatus}
            onChange={(e) => setDraftStatus(e.target.value)}
            className="mt-select"
          >
            <option value="All">All</option>
            <option value="Active">Active</option>
            <option value="Inactive">Inactive</option>
          </select>
        </div>

        <div className="mt-filter-group">
          <span className="mt-filter-label">Joining Date</span>
          <div className="mt-date-wrapper" ref={calendarRef}>
            <button
              type="button"
              onClick={() => setShowCalendar((prev) => !prev)}
              className={`mt-date-btn ${draftDate ? 'active' : ''}`}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#0066ff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <rect width="18" height="18" x="3" y="4" rx="2" ry="2" />
                <line x1="16" x2="16" y1="2" y2="6" />
                <line x1="8" x2="8" y1="2" y2="6" />
                <line x1="3" x2="21" y1="10" y2="10" />
              </svg>
              <span>{formatDisplayDate(draftDate, 'Select Date')}</span>
            </button>

            {showCalendar && (
              <div className="mt-calendar-popover">
                <div className="mt-cal-header">
                  <button
                    type="button"
                    className="mt-cal-nav-btn"
                    onClick={() => setViewDate(new Date(year, month - 1, 1))}
                  >
                    ‹
                  </button>
                  <span className="mt-cal-month-title">
                    {MONTH_NAMES[month]} {year}
                  </span>
                  <button
                    type="button"
                    className="mt-cal-nav-btn"
                    onClick={() => setViewDate(new Date(year, month + 1, 1))}
                  >
                    ›
                  </button>
                </div>

                <div className="mt-cal-weekdays">
                  {WEEK_DAYS.map((dayName) => (
                    <span key={dayName} className="mt-cal-weekday">
                      {dayName}
                    </span>
                  ))}
                </div>

                <div className="mt-cal-grid">
                  {calendarCells.map((day, idx) => {
                    if (!day) {
                      return <span key={`empty-${idx}`} className="mt-cal-empty" />;
                    }
                    const cellKey = toDateKey(year, month, day);
                    const isSelected = draftDate === cellKey;
                    const isToday = todayKey === cellKey;

                    return (
                      <button
                        key={cellKey}
                        type="button"
                        onClick={() => handleDateClick(day)}
                        className={`mt-cal-day ${isSelected ? 'selected' : ''} ${isToday ? 'today' : ''}`}
                      >
                        {day}
                      </button>
                    );
                  })}
                </div>

                <div className="mt-cal-footer">
                  <div className="mt-cal-footer-left">
                    <button
                      type="button"
                      onClick={handleSelectToday}
                      className="mt-cal-today-btn"
                    >
                      Today
                    </button>
                    <button
                      type="button"
                      onClick={() => setDraftDate('')}
                      className="mt-cal-clear-btn"
                    >
                      Clear
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={handleApplyFilters}
                    className="mt-cal-apply-btn"
                  >
                    Apply
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="mt-filter-actions">
          <button
            type="button"
            onClick={handleApplyFilters}
            className="mt-apply-btn"
          >
            Apply
          </button>
          <button
            type="button"
            onClick={handleResetFilters}
            className="mt-reset-btn"
          >
            Reset
          </button>
        </div>
      </div>

      {/* Telecaller Accounts Table Card */}
      <div className="mt-table-card">
        <div className="mt-table-header">
          <div className="mt-table-title-wrap">
            <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="#0066ff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
              <circle cx="9" cy="7" r="4" />
              <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
              <path d="M16 3.13a4 4 0 0 1 0 7.75" />
            </svg>
            <h2 className="mt-table-title">
              Telecaller Accounts {appliedFilters.date ? `(${formatDisplayDate(appliedFilters.date)})` : ''}
            </h2>
          </div>

          <button
            type="button"
            onClick={() => alert('Exporting Telecaller Accounts list...')}
            className="mt-export-btn"
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#0066ff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="7 10 12 15 17 10" />
              <line x1="12" x2="12" y1="15" y2="3" />
            </svg>
            <span>Export</span>
          </button>
        </div>

        <div className="mt-table-scroll">
          <table className="mt-table">
            <thead>
              <tr>
                <th>S.No</th>
                <th>Name</th>
                <th>Email ID</th>
                <th>Mobile Number</th>
                <th>Username</th>
                <th>Status</th>
                <th>Assigned Leads</th>
                <th>Created Date</th>
                <th className="mt-th-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredTelecallers.map((tc, idx) => {
                const isEditingRow = editingTelecaller?.id === tc.id;
                return (
                  <tr
                    key={tc.id}
                    className={isEditingRow ? 'editing-row' : ''}
                  >
                    <td className="mt-td-sno">{idx + 1}</td>
                    <td className="mt-td-name">{tc.name}</td>
                    <td className="mt-td-email">{tc.email}</td>
                    <td className="mt-td-mobile">{tc.mobile}</td>
                    <td className="mt-td-user">{tc.username}</td>
                    <td>
                      <span className={`mt-status-badge ${tc.status === 'Active' ? 'active' : 'inactive'}`}>
                        {tc.status}
                      </span>
                    </td>
                    <td className="mt-td-leads">{tc.assignedLeads}</td>
                    <td className="mt-td-date">{formatDisplayDate(tc.createdDate)}</td>
                    <td>
                      <div className="mt-action-group">
                        <button
                          type="button"
                          title="View Full Details"
                          onClick={() => handleViewClick(tc)}
                          className="mt-icon-btn blue"
                        >
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
                            <circle cx="12" cy="12" r="3" />
                          </svg>
                        </button>

                        <button
                          type="button"
                          title={isEditingRow ? 'Cancel Edit' : 'Edit Telecaller'}
                          onClick={() => handleEditClick(tc)}
                          className={`mt-icon-btn edit-btn ${isEditingRow ? 'active' : 'blue'}`}
                        >
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" />
                            <path d="m15 5 4 4" />
                          </svg>
                        </button>

                        <button
                          type="button"
                          title="Delete Telecaller"
                          onClick={() => handleDelete(tc.id, tc.name)}
                          className="mt-icon-btn red"
                        >
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M3 6h18" />
                            <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
                            <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
                          </svg>
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {filteredTelecallers.length === 0 && (
          <div className="mt-empty-box">
            <div className="mt-empty-circle">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10" />
                <line x1="12" y1="8" x2="12" y2="12" />
                <line x1="12" y1="16" x2="12.01" y2="16" />
              </svg>
            </div>
            <p className="mt-empty-title">
              {appliedFilters.date
                ? `No telecallers joined on ${formatDisplayDate(appliedFilters.date)}`
                : 'No telecaller accounts found matching your filters'}
            </p>
          </div>
        )}
      </div>

      {/* Edit / Re-Change Modal */}
      {editingTelecaller && (
        <div
          className="mt-modal-backdrop"
          onClick={() => setEditingTelecaller(null)}
        >
          <div
            className="mt-modal-card"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mt-modal-header">
              <div>
                <h3 className="mt-modal-title">Edit Telecaller Account</h3>
                <p className="mt-modal-sub">
                  Update or re-change details for {editingTelecaller.name}
                </p>
              </div>
              <button
                type="button"
                className="mt-modal-close"
                onClick={() => setEditingTelecaller(null)}
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="mt-modal-form">
              <div className="mt-modal-grid">
                <div className="mt-modal-field">
                  <label className="mt-modal-label">Full Name *</label>
                  <input
                    type="text"
                    className="mt-modal-input"
                    value={editingTelecaller.name || ''}
                    onChange={(e) =>
                      setEditingTelecaller((prev) => ({ ...prev, name: e.target.value }))
                    }
                    required
                  />
                </div>

                <div className="mt-modal-field">
                  <label className="mt-modal-label">Email ID *</label>
                  <input
                    type="email"
                    className="mt-modal-input"
                    value={editingTelecaller.email || ''}
                    onChange={(e) =>
                      setEditingTelecaller((prev) => ({ ...prev, email: e.target.value }))
                    }
                    required
                  />
                </div>

                <div className="mt-modal-field">
                  <label className="mt-modal-label">Mobile Number *</label>
                  <input
                    type="tel"
                    maxLength={10}
                    className="mt-modal-input"
                    value={editingTelecaller.mobile || ''}
                    onChange={(e) =>
                      setEditingTelecaller((prev) => ({ ...prev, mobile: e.target.value }))
                    }
                    required
                  />
                </div>

                <div className="mt-modal-field">
                  <label className="mt-modal-label">Username *</label>
                  <input
                    type="text"
                    className="mt-modal-input"
                    value={editingTelecaller.username || ''}
                    onChange={(e) =>
                      setEditingTelecaller((prev) => ({ ...prev, username: e.target.value }))
                    }
                    required
                  />
                </div>

                <div className="mt-modal-field">
                  <label className="mt-modal-label">Status</label>
                  <select
                    className="mt-modal-input"
                    value={editingTelecaller.status || 'Active'}
                    onChange={(e) =>
                      setEditingTelecaller((prev) => ({ ...prev, status: e.target.value }))
                    }
                  >
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                  </select>
                </div>

                <div className="mt-modal-field">
                  <label className="mt-modal-label">Assigned Leads</label>
                  <input
                    type="number"
                    min="0"
                    className="mt-modal-input"
                    value={editingTelecaller.assignedLeads ?? 0}
                    onChange={(e) =>
                      setEditingTelecaller((prev) => ({
                        ...prev,
                        assignedLeads: e.target.value,
                      }))
                    }
                  />
                </div>
              </div>

              <div className="mt-modal-footer">
                <button
                  type="button"
                  className="mt-reset-btn"
                  onClick={() => setEditingTelecaller(null)}
                >
                  Cancel
                </button>
                <button type="submit" className="mt-apply-btn">
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}