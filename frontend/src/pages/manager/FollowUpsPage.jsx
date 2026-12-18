import React, { useState, useRef, useEffect, useCallback } from 'react';
import './FollowUps.css';
import { managerAdminApi } from '../../services/managerAdminApi';

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

const WEEK_DAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

const INITIAL_FOLLOWUPS = [
  { id: 'FU-201', leadId: 'AP-1001', studentName: 'Arun Kumar', mobile: '9876543210', telecaller: 'Keerthana', scheduledTime: 'Today, 11:30 AM', scheduledDate: '2026-11-20', notes: 'Wants fee concession details for B.E. CSE', status: 'Pending' },
  { id: 'FU-202', leadId: 'AP-1002', studentName: 'Priya S', mobile: '9786543211', telecaller: 'Manikandan', scheduledTime: 'Today, 02:00 PM', scheduledDate: '2026-11-20', notes: 'Parent discussion pending regarding hostel', status: 'Pending' },
  { id: 'FU-203', leadId: 'AP-1003', studentName: 'Vignesh R', mobile: '9123456789', telecaller: 'Divya', scheduledTime: 'Today, 10:00 AM', scheduledDate: '2026-11-20', notes: 'Visited campus; confirmed seat reservation', status: 'Completed' },
  { id: 'FU-204', leadId: 'AP-1004', studentName: 'Kavya M', mobile: '9876501234', telecaller: 'Suresh', scheduledTime: 'Yesterday, 04:30 PM', scheduledDate: '2026-11-19', notes: 'Call not answered; need to re-dial', status: 'Overdue' },
  { id: 'FU-205', leadId: 'AP-1005', studentName: 'Dinesh K', mobile: '9843216780', telecaller: 'Hari', scheduledTime: 'Today, 04:00 PM', scheduledDate: '2026-11-20', notes: 'Requested brochure on WhatsApp', status: 'Rescheduled' },
  { id: 'FU-206', leadId: 'AP-1006', studentName: 'Divya S', mobile: '9567812345', telecaller: 'Keerthana', scheduledTime: 'Today, 01:15 PM', scheduledDate: '2026-11-20', notes: 'Scholarship eligibility checked', status: 'Completed' },
  { id: 'FU-207', leadId: 'AP-1007', studentName: 'Suresh R', mobile: '9023456781', telecaller: 'Manikandan', scheduledTime: 'Yesterday, 05:00 PM', scheduledDate: '2026-11-19', notes: 'Comparing with neighboring polytechnic', status: 'Overdue' },
];

function normalizeFollowUp(item, idx = 0) {
  return {
    id: item.id || item._id || `FU-${201 + idx}`,
    rawId: item._id || item.id,
    leadId: item.leadId || item.lead?._id || item.lead?.personalId || item.lead?.id || '-',
    rawLeadId: item.lead?._id || item.leadId || item.lead?.id,
    studentName: item.studentName || item.student?.name || item.name || 'Student',
    mobile: item.mobile || item.phone || item.student?.mobile || '',
    telecaller: item.telecallerName || item.telecaller?.fullName || item.telecaller?.name || item.telecaller || '-',
    scheduledTime: item.scheduledTime || item.scheduledAt || '-',
    scheduledDate: item.scheduledDate || (item.scheduledAt ? String(item.scheduledAt).slice(0, 10) : ''),
    notes: item.notes || item.remarks || '-',
    status: item.status || 'Pending',
  };
}

export default function FollowUpsPage() {
  const [followups, setFollowups] = useState(INITIAL_FOLLOWUPS);

  const [draftSearch, setDraftSearch] = useState('');
  const [draftTelecaller, setDraftTelecaller] = useState('All Telecallers');
  const [draftStatus, setDraftStatus] = useState('All Status');
  const [draftDate, setDraftDate] = useState('');

  const [appliedFilters, setAppliedFilters] = useState({
    search: '',
    telecaller: 'All Telecallers',
    status: 'All Status',
    date: '',
  });

  const [showCalendar, setShowCalendar] = useState(false);
  const [viewDate, setViewDate] = useState(new Date(2026, 10, 1));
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

  const fetchFollowups = useCallback(async (params = {}) => {
    try {
      const res = await managerAdminApi.getFollowUps(params);
      const list = Array.isArray(res) ? res : res?.followUps || res?.followups || res?.data || [];
      if (list.length > 0) {
        setFollowups(list.map((item, idx) => normalizeFollowUp(item, idx)));
      }
    } catch {
      // Fallback to initial followups
    }
  }, []);

  useEffect(() => {
    fetchFollowups();
  }, [fetchFollowups]);

  const toDateKey = (year, month, day) => {
    const m = String(month + 1).padStart(2, '0');
    const d = String(day).padStart(2, '0');
    return `${year}-${m}-${d}`;
  };

  const formatDisplayDate = (dateStr) => {
    if (!dateStr) return 'Select Date';
    const [y, m, d] = dateStr.split('-').map(Number);
    const dateObj = new Date(y, m - 1, d);
    return dateObj.toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  };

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
    const next = {
      search: draftSearch.trim(),
      telecaller: draftTelecaller,
      status: draftStatus,
      date: draftDate,
    };
    setAppliedFilters(next);
    setShowCalendar(false);
    fetchFollowups({
      search: next.search || undefined,
      telecaller: next.telecaller !== 'All Telecallers' ? next.telecaller : undefined,
      status: next.status !== 'All Status' ? next.status : undefined,
      date: next.date || undefined,
    });
  };

  const handleResetFilters = () => {
    setDraftSearch('');
    setDraftTelecaller('All Telecallers');
    setDraftStatus('All Status');
    setDraftDate('');
    setAppliedFilters({
      search: '',
      telecaller: 'All Telecallers',
      status: 'All Status',
      date: '',
    });
    setShowCalendar(false);
    fetchFollowups();
  };

  const handleToggleStatus = async (item) => {
    const nextStatus = item.status === 'Completed' ? 'Pending' : 'Completed';

    setFollowups((prev) =>
      prev.map((row) => (row.id === item.id ? { ...row, status: nextStatus } : row))
    );

    const targetLeadId = item.rawLeadId || item.leadId;
    const targetFollowUpId = item.rawId || item.id;
    const isMockId = String(targetFollowUpId).startsWith('FU-') || String(targetLeadId).startsWith('AP-');

    if (targetLeadId && targetFollowUpId && !isMockId) {
      try {
        await managerAdminApi.updateFollowUpActivity(targetLeadId, targetFollowUpId, {
          status: nextStatus,
        });
      } catch {
        // Keep UI state if backend update fails
      }
    }
  };

  const filteredFollowups = followups.filter((item) => {
    const query = appliedFilters.search.toLowerCase();
    const matchesSearch =
      !query ||
      item.studentName.toLowerCase().includes(query) ||
      item.leadId.toLowerCase().includes(query) ||
      item.mobile.includes(query);

    const matchesTelecaller =
      appliedFilters.telecaller === 'All Telecallers' || item.telecaller === appliedFilters.telecaller;

    const matchesStatus =
      appliedFilters.status === 'All Status' || item.status === appliedFilters.status;

    const matchesDate =
      !appliedFilters.date || item.scheduledDate === appliedFilters.date;

    return matchesSearch && matchesTelecaller && matchesStatus && matchesDate;
  });

  const getStatusClass = (status) => {
    switch (status) {
      case 'Completed':
        return 'completed';
      case 'Overdue':
        return 'overdue';
      case 'Rescheduled':
        return 'rescheduled';
      default:
        return 'pending';
    }
  };

  const todayCount = followups.length;
  const completedCount = followups.filter((f) => f.status === 'Completed').length;
  const pendingCount = followups.filter((f) => f.status === 'Pending').length;
  const overdueCount = followups.filter((f) => f.status === 'Overdue').length;

  const today = new Date();
  const todayKey = toDateKey(today.getFullYear(), today.getMonth(), today.getDate());

  return (
    <div className="fu-container">
      <div>
        <h1 className="fu-title">Follow-ups Management</h1>
        <p className="fu-breadcrumb">Admizan Panel / Manager Admin / Follow-ups</p>
      </div>

      <div className="fu-metrics-grid">
        <div className="fu-metric-card">
          <div>
            <p className="fu-metric-label">Follow-ups Today</p>
            <h3 className="fu-metric-val val-blue">{todayCount}</h3>
          </div>
          <div className="fu-metric-icon icon-blue">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10" />
              <polyline points="12 6 12 12 16 14" />
            </svg>
          </div>
        </div>

        <div className="fu-metric-card">
          <div>
            <p className="fu-metric-label">Completed</p>
            <h3 className="fu-metric-val val-green">{completedCount}</h3>
          </div>
          <div className="fu-metric-icon icon-green">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
              <polyline points="22 4 12 14.01 9 11.01" />
            </svg>
          </div>
        </div>

        <div className="fu-metric-card">
          <div>
            <p className="fu-metric-label">Pending</p>
            <h3 className="fu-metric-val val-amber">{pendingCount}</h3>
          </div>
          <div className="fu-metric-icon icon-amber">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="8" x2="12" y2="12" />
              <line x1="12" y1="16" x2="12.01" y2="16" />
            </svg>
          </div>
        </div>

        <div className="fu-metric-card">
          <div>
            <p className="fu-metric-label">Overdue</p>
            <h3 className="fu-metric-val val-red">{overdueCount}</h3>
          </div>
          <div className="fu-metric-icon icon-red">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
              <line x1="12" y1="9" x2="12" y2="13" />
              <line x1="12" y1="17" x2="12.01" y2="17" />
            </svg>
          </div>
        </div>
      </div>

      <div className="fu-filter-card">
        <div className="fu-search-box">
          <svg className="fu-search-icon" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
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
            placeholder="Search by student name, lead ID, or mobile..."
            className="fu-search-input"
          />
        </div>

        <select
          value={draftTelecaller}
          onChange={(e) => setDraftTelecaller(e.target.value)}
          className="fu-select"
        >
          <option value="All Telecallers">All Telecallers</option>
          <option value="Keerthana">Keerthana</option>
          <option value="Manikandan">Manikandan</option>
          <option value="Divya">Divya</option>
          <option value="Suresh">Suresh</option>
          <option value="Hari">Hari</option>
        </select>

        <select
          value={draftStatus}
          onChange={(e) => setDraftStatus(e.target.value)}
          className="fu-select"
        >
          <option value="All Status">All Status</option>
          <option value="Pending">Pending</option>
          <option value="Completed">Completed</option>
          <option value="Overdue">Overdue</option>
          <option value="Rescheduled">Rescheduled</option>
        </select>

        <div className="fu-date-wrapper" ref={calendarRef}>
          <button
            type="button"
            onClick={() => setShowCalendar((prev) => !prev)}
            className={`fu-date-btn ${draftDate ? 'active' : ''}`}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#0066ff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect width="18" height="18" x="3" y="4" rx="2" ry="2" />
              <line x1="16" x2="16" y1="2" y2="6" />
              <line x1="8" x2="8" y1="2" y2="6" />
              <line x1="3" x2="21" y1="10" y2="10" />
            </svg>
            <span>{formatDisplayDate(draftDate)}</span>
          </button>

          {showCalendar && (
            <div className="fu-calendar-popover">
              <div className="fu-cal-header">
                <button
                  type="button"
                  className="fu-cal-nav-btn"
                  onClick={() => setViewDate(new Date(year, month - 1, 1))}
                >
                  ‹
                </button>
                <span className="fu-cal-month-title">
                  {MONTH_NAMES[month]} {year}
                </span>
                <button
                  type="button"
                  className="fu-cal-nav-btn"
                  onClick={() => setViewDate(new Date(year, month + 1, 1))}
                >
                  ›
                </button>
              </div>

              <div className="fu-cal-weekdays">
                {WEEK_DAYS.map((dayName) => (
                  <span key={dayName} className="fu-cal-weekday">
                    {dayName}
                  </span>
                ))}
              </div>

              <div className="fu-cal-grid">
                {calendarCells.map((day, idx) => {
                  if (!day) {
                    return <span key={`empty-${idx}`} className="fu-cal-empty" />;
                  }
                  const cellKey = toDateKey(year, month, day);
                  const isSelected = draftDate === cellKey;
                  const isToday = todayKey === cellKey;

                  return (
                    <button
                      key={cellKey}
                      type="button"
                      onClick={() => handleDateClick(day)}
                      className={`fu-cal-day ${isSelected ? 'selected' : ''} ${isToday ? 'today' : ''}`}
                    >
                      {day}
                    </button>
                  );
                })}
              </div>

              <div className="fu-cal-footer">
                <div className="fu-cal-footer-left">
                  <button
                    type="button"
                    onClick={handleSelectToday}
                    className="fu-cal-today-btn"
                  >
                    Today
                  </button>
                  <button
                    type="button"
                    onClick={() => setDraftDate('')}
                    className="fu-cal-clear-btn"
                  >
                    Clear
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleApplyFilters}
                  className="fu-cal-apply-btn"
                >
                  Apply
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="fu-filter-actions">
          <button
            type="button"
            onClick={handleApplyFilters}
            className="fu-btn-apply"
          >
            Apply
          </button>
          <button
            type="button"
            onClick={handleResetFilters}
            className="fu-btn-reset"
          >
            Reset
          </button>
        </div>
      </div>

      <div className="fu-table-card">
        <div className="fu-table-scroll">
          <table className="fu-table">
            <thead>
              <tr>
                <th className="fu-th-first">Lead ID</th>
                <th>Student Name</th>
                <th>Mobile</th>
                <th>Telecaller</th>
                <th>Scheduled On</th>
                <th>Call Notes &amp; Discussion</th>
                <th>Status</th>
                <th className="fu-th-last">Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredFollowups.length > 0 ? (
                filteredFollowups.map((item) => (
                  <tr key={item.id} className="fu-tr">
                    <td className="fu-td fu-td-first fu-td-id">{item.leadId}</td>
                    <td className="fu-td fu-td-name">{item.studentName}</td>
                    <td className="fu-td fu-td-mono">{item.mobile}</td>
                    <td className="fu-td fu-td-tc">{item.telecaller}</td>
                    <td className="fu-td fu-td-muted">{item.scheduledTime}</td>
                    <td className="fu-td fu-td-notes">{item.notes}</td>
                    <td className="fu-td">
                      <span className={`fu-badge ${getStatusClass(item.status)}`}>
                        {item.status}
                      </span>
                    </td>
                    <td className="fu-td fu-td-last">
                      <button
                        type="button"
                        onClick={() => handleToggleStatus(item)}
                        className={`fu-action-btn ${item.status === 'Completed' ? 'is-completed' : ''}`}
                      >
                        {item.status === 'Completed' ? 'Mark Pending' : 'Mark Done'}
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="8" className="fu-empty-cell">
                    {appliedFilters.date
                      ? `No follow-ups scheduled on ${formatDisplayDate(appliedFilters.date)}.`
                      : 'No follow-up records found matching your filters.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="fu-pagination">
          <span>
            Showing 1 to {filteredFollowups.length} of {followups.length} follow-ups
          </span>
          <div className="fu-pagination-controls">
            <button type="button" className="fu-page-btn">&lt;</button>
            <button type="button" className="fu-page-btn active">1</button>
            <button type="button" className="fu-page-btn">&gt;</button>
          </div>
        </div>
      </div>
    </div>
  );
}