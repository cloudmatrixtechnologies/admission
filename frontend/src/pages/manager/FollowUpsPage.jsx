import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import './FollowUps.css';
import { managerAdminApi } from '../../services/managerAdminApi';

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

const WEEK_DAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

function unwrapFollowUpPayload(res) {
  const payload = res?.data && typeof res.data === 'object' && !Array.isArray(res.data)
    ? res.data
    : res || {};

  const list = Array.isArray(payload?.followUpActivity)
    ? payload.followUpActivity
    : Array.isArray(payload?.followUps)
    ? payload.followUps
    : Array.isArray(payload?.followups)
    ? payload.followups
    : Array.isArray(res?.data)
    ? res.data
    : Array.isArray(res)
    ? res
    : [];

  return {
    list,
    summary: {
      totalFollowUps: payload?.totalFollowUps ?? null,
      completedCount: payload?.completedCount ?? null,
      pendingCount: payload?.pendingCount ?? null,
      missedCount: payload?.missedCount ?? null,
    },
  };
}

function normalizeFollowUp(item, idx = 0) {
  const studentObj =
    typeof item.student === 'object' && item.student !== null ? item.student : null;
  const telecallerObj =
    typeof item.telecaller === 'object' && item.telecaller !== null ? item.telecaller : null;
  const scheduledRaw = item.followUpDate || item.scheduledTime || item.scheduledAt || '';

  return {
    id: item.followUpId || item.id || item._id || `FU-${idx + 1}`,
    rawId: item.followUpId || item._id || item.id,
    leadId: studentObj?.studentId || item.leadId || item.lead?._id || item.lead?.personalId || '-',
    rawLeadId: item.leadId || item.lead?._id || item.lead?.id,
    studentName: studentObj?.fullName || item.studentName || studentObj?.name || item.name || 'Student',
    mobile: item.mobile || item.phone || studentObj?.mobile || telecallerObj?.mobileNumber || '—',
    telecaller:
      telecallerObj?.fullName ||
      telecallerObj?.name ||
      item.telecallerName ||
      (typeof item.telecaller === 'string' ? item.telecaller : '-') ||
      '-',
    scheduledTime: scheduledRaw
      ? new Date(scheduledRaw).toLocaleString('en-IN', {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        })
      : '-',
    scheduledDate: scheduledRaw ? String(scheduledRaw).slice(0, 10) : '',
    notes: item.notes || item.remarks || '-',
    status: item.status || 'pending',
  };
}

export default function FollowUpsPage() {
  const [followups, setFollowups] = useState([]);
  const [backendSummary, setBackendSummary] = useState({
    totalFollowUps: null,
    completedCount: null,
    pendingCount: null,
    missedCount: null,
  });
  const [loading, setLoading] = useState(true);

  // Discussion Notes modal state
  const [noteTarget, setNoteTarget] = useState(null);
  const [noteReason, setNoteReason] = useState('');
  const [noteText, setNoteText] = useState('');
  const [savingNote, setSavingNote] = useState(false);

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
  const [viewDate, setViewDate] = useState(new Date());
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
    setLoading(true);
    try {
      const res = await managerAdminApi.getFollowUps(params);
      const { list, summary } = unwrapFollowUpPayload(res);
      setFollowups(list.map((item, idx) => normalizeFollowUp(item, idx)));
      setBackendSummary(summary);
    } catch {
      setFollowups([]);
      setBackendSummary({
        totalFollowUps: null,
        completedCount: null,
        pendingCount: null,
        missedCount: null,
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchFollowups();
  }, [fetchFollowups]);

  const telecallerOptions = useMemo(() => {
    const set = new Set(followups.map((f) => f.telecaller).filter((t) => t && t !== '-'));
    return ['All Telecallers', ...Array.from(set)];
  }, [followups]);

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
  for (let i = 0; i < firstDayIndex; i++) calendarCells.push(null);
  for (let day = 1; day <= daysInMonth; day++) calendarCells.push(day);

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
      status: next.status !== 'All Status' ? next.status.toLowerCase() : undefined,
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
    const normalizedCurrent = String(item.status || '').toLowerCase();
    const nextStatus = normalizedCurrent === 'completed' ? 'pending' : 'completed';
    const targetLeadId = item.rawLeadId || item.leadId;
    const targetFollowUpId = item.rawId || item.id;

    setFollowups((prev) =>
      prev.map((row) => (row.id === item.id ? { ...row, status: nextStatus } : row))
    );

    if (targetLeadId && targetFollowUpId) {
      try {
        await managerAdminApi.updateFollowUpActivity(targetLeadId, targetFollowUpId, {
          status: nextStatus,
        });
      } catch {
        fetchFollowups();
      }
    }
  };

  const openNoteModal = (item) => {
    setNoteTarget(item);
    setNoteReason('');
    setNoteText(item.notes && item.notes !== '-' ? item.notes : '');
  };

  const handleSaveNotes = async (e) => {
    e.preventDefault();
    if (!noteTarget) return;
    const trimmedReason = noteReason.trim();
    const trimmedNotes = noteText.trim();
    const combinedNotes = trimmedReason
      ? `${trimmedReason}${trimmedNotes ? ` — ${trimmedNotes}` : ''}`
      : trimmedNotes || '-';

    const targetLeadId = noteTarget.rawLeadId || noteTarget.leadId;
    const targetFollowUpId = noteTarget.rawId || noteTarget.id;

    setSavingNote(true);
    setFollowups((prev) =>
      prev.map((row) => (row.id === noteTarget.id ? { ...row, notes: combinedNotes } : row))
    );

    if (targetLeadId && targetFollowUpId) {
      try {
        await managerAdminApi.updateFollowUpActivity(targetLeadId, targetFollowUpId, {
          notes: combinedNotes,
        });
      } catch {
        // Keep optimistic note update in UI if backend doesn't accept notes update
      }
    }
    setSavingNote(false);
    setNoteTarget(null);
  };

  const filteredFollowups = followups.filter((item) => {
    const query = appliedFilters.search.toLowerCase();
    const matchesSearch =
      !query ||
      item.studentName.toLowerCase().includes(query) ||
      item.leadId.toLowerCase().includes(query) ||
      item.mobile.toLowerCase().includes(query);

    const matchesTelecaller =
      appliedFilters.telecaller === 'All Telecallers' || item.telecaller === appliedFilters.telecaller;

    const matchesStatus =
      appliedFilters.status === 'All Status' ||
      String(item.status || '').toLowerCase() === appliedFilters.status.toLowerCase();

    const matchesDate =
      !appliedFilters.date || item.scheduledDate === appliedFilters.date;

    return matchesSearch && matchesTelecaller && matchesStatus && matchesDate;
  });

  const getStatusClass = (status) => {
    switch (String(status || '').toLowerCase()) {
      case 'completed':
        return 'completed';
      case 'overdue':
      case 'missed':
        return 'overdue';
      case 'rescheduled':
        return 'rescheduled';
      default:
        return 'pending';
    }
  };

  const todayCount = backendSummary.totalFollowUps ?? followups.length;
  const completedCount =
    backendSummary.completedCount ??
    followups.filter((f) => String(f.status).toLowerCase() === 'completed').length;
  const pendingCount =
    backendSummary.pendingCount ??
    followups.filter((f) => String(f.status).toLowerCase() === 'pending').length;
  const overdueCount =
    backendSummary.missedCount ??
    followups.filter((f) => ['overdue', 'missed'].includes(String(f.status).toLowerCase())).length;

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
          {telecallerOptions.map((tc) => (
            <option key={tc} value={tc}>{tc}</option>
          ))}
        </select>

        <select
          value={draftStatus}
          onChange={(e) => setDraftStatus(e.target.value)}
          className="fu-select"
        >
          <option value="All Status">All Status</option>
          <option value="pending">Pending</option>
          <option value="completed">Completed</option>
          <option value="missed">Missed / Overdue</option>
          <option value="rescheduled">Rescheduled</option>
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
                <button type="button" className="fu-cal-nav-btn" onClick={() => setViewDate(new Date(year, month - 1, 1))}>
                  ‹
                </button>
                <span className="fu-cal-month-title">{MONTH_NAMES[month]} {year}</span>
                <button type="button" className="fu-cal-nav-btn" onClick={() => setViewDate(new Date(year, month + 1, 1))}>
                  ›
                </button>
              </div>

              <div className="fu-cal-weekdays">
                {WEEK_DAYS.map((dayName) => (
                  <span key={dayName} className="fu-cal-weekday">{dayName}</span>
                ))}
              </div>

              <div className="fu-cal-grid">
                {calendarCells.map((day, idx) => {
                  if (!day) return <span key={`empty-${idx}`} className="fu-cal-empty" />;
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
                  <button type="button" onClick={handleSelectToday} className="fu-cal-today-btn">Today</button>
                  <button type="button" onClick={() => setDraftDate('')} className="fu-cal-clear-btn">Clear</button>
                </div>
                <button type="button" onClick={handleApplyFilters} className="fu-cal-apply-btn">Apply</button>
              </div>
            </div>
          )}
        </div>

        <div className="fu-filter-actions">
          <button type="button" onClick={handleApplyFilters} className="fu-btn-apply">Apply</button>
          <button type="button" onClick={handleResetFilters} className="fu-btn-reset">Reset</button>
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
              {loading ? (
                <tr>
                  <td colSpan="8" className="fu-empty-cell">Loading follow-ups...</td>
                </tr>
              ) : filteredFollowups.length > 0 ? (
                filteredFollowups.map((item) => {
                  const isDone = String(item.status).toLowerCase() === 'completed';
                  return (
                    <tr key={item.id} className="fu-tr">
                      <td className="fu-td fu-td-first fu-td-id">{item.leadId}</td>
                      <td className="fu-td fu-td-name">{item.studentName}</td>
                      <td className="fu-td fu-td-mono">{item.mobile}</td>
                      <td className="fu-td fu-td-tc">{item.telecaller}</td>
                      <td className="fu-td fu-td-muted">{item.scheduledTime}</td>
                      <td className="fu-td fu-td-notes">
                        <button
                          type="button"
                          onClick={() => openNoteModal(item)}
                          className="fu-btn-reset"
                          style={{ padding: '4px 10px', fontSize: '12px' }}
                        >
                          {item.notes && item.notes !== '-' ? item.notes : 'Add Notes'}
                        </button>
                      </td>
                      <td className="fu-td">
                        <span className={`fu-badge ${getStatusClass(item.status)}`}>{item.status}</span>
                      </td>
                      <td className="fu-td fu-td-last">
                        <button
                          type="button"
                          onClick={() => handleToggleStatus(item)}
                          className={`fu-action-btn ${isDone ? 'is-completed' : ''}`}
                        >
                          {isDone ? 'Mark Pending' : 'Mark Done'}
                        </button>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan="8" className="fu-empty-cell">
                    {appliedFilters.date
                      ? `No follow-ups scheduled on ${formatDisplayDate(appliedFilters.date)}.`
                      : 'No follow-up records found in the database yet.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="fu-pagination">
          <span>
            Showing {filteredFollowups.length > 0 ? 1 : 0} to {filteredFollowups.length} of {followups.length} follow-ups
          </span>
          <div className="fu-pagination-controls">
            <button type="button" className="fu-page-btn">&lt;</button>
            <button type="button" className="fu-page-btn active">1</button>
            <button type="button" className="fu-page-btn">&gt;</button>
          </div>
        </div>
      </div>

      {noteTarget && (
        <div className="dn-backdrop" onClick={() => !savingNote && setNoteTarget(null)}>
          <div className="dn-modal" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
            <div className="dn-header">
              <h2 className="dn-title">Discussion Notes — {noteTarget.studentName}</h2>
              <button
                type="button"
                className="dn-close"
                onClick={() => setNoteTarget(null)}
                disabled={savingNote}
                aria-label="Close modal"
              >
                ×
              </button>
            </div>
            <form onSubmit={handleSaveNotes} className="dn-form">
              <label className="dn-label">
                Reason
                <input
                  type="text"
                  value={noteReason}
                  onChange={(e) => setNoteReason(e.target.value)}
                  placeholder="e.g. Fee concession inquiry, parent callback..."
                  className="dn-input"
                  disabled={savingNote}
                />
              </label>
              <label className="dn-label">
                Discussion Notes
                <textarea
                  rows={4}
                  value={noteText}
                  onChange={(e) => setNoteText(e.target.value)}
                  placeholder="Enter discussion notes..."
                  className="dn-textarea"
                  disabled={savingNote}
                />
              </label>
              <div className="dn-actions">
                <button
                  type="button"
                  className="dn-btn-cancel"
                  onClick={() => setNoteTarget(null)}
                  disabled={savingNote}
                >
                  Cancel
                </button>
                <button type="submit" className="dn-btn-save" disabled={savingNote}>
                  {savingNote ? 'Saving...' : 'Save Notes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}