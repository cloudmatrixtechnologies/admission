import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import './CallActivity.css';
import { managerAdminApi } from '../../services/managerAdminApi';

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

const WEEK_DAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

function unwrapCallActivityPayload(res) {
  const payload = res?.data && typeof res.data === 'object' && !Array.isArray(res.data)
    ? res.data
    : res || {};

  const list = Array.isArray(payload?.callLogs)
    ? payload.callLogs
    : Array.isArray(payload?.logs)
    ? payload.logs
    : Array.isArray(payload?.calls)
    ? payload.calls
    : Array.isArray(res?.data)
    ? res.data
    : Array.isArray(res)
    ? res
    : [];

  return {
    list,
    summary: payload?.summary || null,
  };
}

function normalizeCallLog(item, idx = 0) {
  const studentObj =
    typeof item.student === 'object' && item.student !== null ? item.student : null;
  const telecallerObj =
    typeof item.telecaller === 'object' && item.telecaller !== null ? item.telecaller : null;
  const rawTime = item.calledAt || item.timestamp || item.createdAt || '';

  return {
    id: item._id || item.id || `CALL-${idx + 1}`,
    rawId: item._id || item.id,
    studentName: studentObj?.fullName || item.studentName || item.name || '—',
    leadId: item.leadId || item.lead?._id || item.lead?.personalId || item.lead?.id || '-',
    mobile: item.mobile || item.phone || studentObj?.mobile || '—',
    telecaller:
      telecallerObj?.fullName ||
      item.telecallerName ||
      item.assignedTelecaller ||
      item.calledBy ||
      '-',
    duration: item.duration || '0m 00s',
    outcome: item.outcome || item.status || 'connected',
    notes: item.remarks || item.notes || '-',
    timestamp: rawTime
      ? new Date(rawTime).toLocaleString('en-IN', {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        })
      : '-',
    callDate: rawTime ? String(rawTime).slice(0, 10) : '',
  };
}

async function syncCallNotesToBackend(target, payload) {
  const callId = target.rawId || target.id;
  if (typeof managerAdminApi.updateCallNotes === 'function') {
    return managerAdminApi.updateCallNotes(callId, payload);
  }
  if (typeof managerAdminApi.updateCallActivity === 'function') {
    return managerAdminApi.updateCallActivity(callId, payload);
  }
  if (typeof managerAdminApi.updateFollowUpActivity === 'function' && target.leadId && target.leadId !== '-') {
    return managerAdminApi.updateFollowUpActivity(target.leadId, callId, payload);
  }
  return null;
}

export default function CallActivityPage() {
  const [callLogs, setCallLogs] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);

  // Discussion Notes modal state
  const [noteTarget, setNoteTarget] = useState(null);
  const [noteReason, setNoteReason] = useState('');
  const [noteText, setNoteText] = useState('');
  const [savingNote, setSavingNote] = useState(false);

  const [draftSearch, setDraftSearch] = useState('');
  const [draftTelecaller, setDraftTelecaller] = useState('All Telecallers');
  const [draftOutcome, setDraftOutcome] = useState('All Outcomes');
  const [draftDate, setDraftDate] = useState('');

  const [appliedFilters, setAppliedFilters] = useState({
    search: '',
    telecaller: 'All Telecallers',
    outcome: 'All Outcomes',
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

  const fetchCallLogs = useCallback(async (params = {}) => {
    setLoading(true);
    try {
      const res = await managerAdminApi.getCallActivity(params);
      const { list, summary: apiSummary } = unwrapCallActivityPayload(res);
      setCallLogs(list.map((item, idx) => normalizeCallLog(item, idx)));
      setSummary(apiSummary);
    } catch {
      setCallLogs([]);
      setSummary(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCallLogs();
  }, [fetchCallLogs]);

  const telecallerOptions = useMemo(() => {
    const set = new Set(callLogs.map((l) => l.telecaller).filter((t) => t && t !== '-'));
    return ['All Telecallers', ...Array.from(set)];
  }, [callLogs]);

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
      outcome: draftOutcome,
      date: draftDate,
    };
    setAppliedFilters(next);
    setShowCalendar(false);
    fetchCallLogs({
      search: next.search || undefined,
      telecaller: next.telecaller !== 'All Telecallers' ? next.telecaller : undefined,
      outcome: next.outcome !== 'All Outcomes' ? next.outcome : undefined,
      date: next.date || undefined,
    });
  };

  const handleResetFilters = () => {
    setDraftSearch('');
    setDraftTelecaller('All Telecallers');
    setDraftOutcome('All Outcomes');
    setDraftDate('');
    setAppliedFilters({
      search: '',
      telecaller: 'All Telecallers',
      outcome: 'All Outcomes',
      date: '',
    });
    setShowCalendar(false);
    fetchCallLogs();
  };

  const openNoteModal = (log) => {
    setNoteTarget(log);
    setNoteReason('');
    setNoteText(log.notes && log.notes !== '-' ? log.notes : '');
  };

  const handleSaveNotes = async (e) => {
    e.preventDefault();
    if (!noteTarget) return;
    const trimmedReason = noteReason.trim();
    const trimmedNotes = noteText.trim();
    const combinedNotes = trimmedReason
      ? `${trimmedReason}${trimmedNotes ? ` — ${trimmedNotes}` : ''}`
      : trimmedNotes || '-';

    setSavingNote(true);
    try {
      await syncCallNotesToBackend(noteTarget, {
        reason: trimmedReason || undefined,
        notes: combinedNotes,
        remarks: combinedNotes,
      });
      await fetchCallLogs();
      setNoteTarget(null);
    } catch (err) {
      alert(err?.message || 'Failed to save call notes to backend.');
    } finally {
      setSavingNote(false);
    }
  };

  const filteredLogs = callLogs.filter((item) => {
    const query = appliedFilters.search.toLowerCase();
    const matchesSearch =
      !query ||
      item.studentName.toLowerCase().includes(query) ||
      item.leadId.toLowerCase().includes(query) ||
      item.id.toLowerCase().includes(query) ||
      item.mobile.toLowerCase().includes(query);

    const matchesTelecaller =
      appliedFilters.telecaller === 'All Telecallers' || item.telecaller === appliedFilters.telecaller;

    const matchesOutcome =
      appliedFilters.outcome === 'All Outcomes' ||
      String(item.outcome || '').toLowerCase() === appliedFilters.outcome.toLowerCase();

    const matchesDate =
      !appliedFilters.date || item.callDate === appliedFilters.date;

    return matchesSearch && matchesTelecaller && matchesOutcome && matchesDate;
  });

  const handleExportReport = () => {
    const headers = [
      'Call ID',
      'Student Name',
      'Lead ID',
      'Mobile',
      'Telecaller',
      'Duration',
      'Outcome',
      'Call Notes',
      'Timestamp',
    ];
    const rows = filteredLogs.map((log) => [
      log.id,
      log.studentName,
      log.leadId,
      log.mobile,
      log.telecaller,
      log.duration,
      log.outcome,
      log.notes,
      log.timestamp,
    ]);
    const csv = [headers, ...rows]
      .map((r) => r.map((v) => `"${String(v ?? '').replaceAll('"', '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `call-activity-report-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const getOutcomeClass = (outcome) => {
    switch (String(outcome || '').toLowerCase()) {
      case 'connected':
        return 'connected';
      case 'follow_up':
      case 'follow-up':
        return 'followup';
      case 'not_interested':
      case 'not interested':
        return 'not-interested';
      default:
        return 'busy';
    }
  };

  const totalCallsCount = summary?.totalCalls ?? filteredLogs.length;
  const connectedCount =
    summary?.connectedCalls ??
    filteredLogs.filter((l) => String(l.outcome).toLowerCase() === 'connected').length;
  const followUpCount =
    summary?.followUpCalls ??
    filteredLogs.filter((l) => ['follow_up', 'follow-up'].includes(String(l.outcome).toLowerCase())).length;
  const notInterestedCount =
    summary?.notInterestedCalls ??
    filteredLogs.filter((l) => ['not_interested', 'not interested'].includes(String(l.outcome).toLowerCase())).length;

  const today = new Date();
  const todayKey = toDateKey(today.getFullYear(), today.getMonth(), today.getDate());

  return (
    <div className="ca-container">
      <div>
        <h1 className="ca-title">Call Activity</h1>
        <p className="ca-breadcrumb">Admizan Panel / Manager Admin / Call Activity</p>
      </div>

      <div className="ca-metrics-grid">
        <div className="ca-metric-card">
          <div>
            <p className="ca-metric-label">Total Calls</p>
            <h3 className="ca-metric-val val-blue">{totalCallsCount}</h3>
          </div>
          <div className="ca-metric-icon icon-blue">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
            </svg>
          </div>
        </div>

        <div className="ca-metric-card">
          <div>
            <p className="ca-metric-label">Connected</p>
            <h3 className="ca-metric-val val-green">{connectedCount}</h3>
          </div>
          <div className="ca-metric-icon icon-green">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
              <polyline points="22 4 12 14.01 9 11.01" />
            </svg>
          </div>
        </div>

        <div className="ca-metric-card">
          <div>
            <p className="ca-metric-label">Follow-up Required</p>
            <h3 className="ca-metric-val val-amber">{followUpCount}</h3>
          </div>
          <div className="ca-metric-icon icon-amber">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10" />
              <polyline points="12 6 12 12 16 14" />
            </svg>
          </div>
        </div>

        <div className="ca-metric-card">
          <div>
            <p className="ca-metric-label">Not Interested</p>
            <h3 className="ca-metric-val val-red">{notInterestedCount}</h3>
          </div>
          <div className="ca-metric-icon icon-red">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10" />
              <line x1="15" y1="9" x2="9" y2="15" />
              <line x1="9" y1="9" x2="15" y2="15" />
            </svg>
          </div>
        </div>
      </div>

      <div className="ca-filter-card">
        <div className="ca-search-box">
          <svg className="ca-search-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="11" cy="11" r="8" />
            <path d="m21 21-4.3-4.3" />
          </svg>
          <input
            type="text"
            value={draftSearch}
            onChange={(e) => setDraftSearch(e.target.value)}
            placeholder="Search by student name, lead ID, or mobile..."
            className="ca-search-input"
          />
        </div>

        <select
          value={draftTelecaller}
          onChange={(e) => setDraftTelecaller(e.target.value)}
          className="ca-select"
        >
          {telecallerOptions.map((tc) => (
            <option key={tc} value={tc}>{tc}</option>
          ))}
        </select>

        <select
          value={draftOutcome}
          onChange={(e) => setDraftOutcome(e.target.value)}
          className="ca-select"
        >
          <option value="All Outcomes">All Outcomes</option>
          <option value="connected">Connected</option>
          <option value="follow_up">Follow-up</option>
          <option value="not_interested">Not Interested</option>
          <option value="no_answer">No Answer</option>
          <option value="busy">Busy</option>
        </select>

        <div className="ca-date-wrapper" ref={calendarRef}>
          <button
            type="button"
            onClick={() => setShowCalendar((prev) => !prev)}
            className={`ca-date-btn ${draftDate ? 'active' : ''}`}
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#0066ff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect width="18" height="18" x="3" y="4" rx="2" ry="2" />
              <line x1="16" x2="16" y1="2" y2="6" />
              <line x1="8" x2="8" y1="2" y2="6" />
              <line x1="3" x2="21" y1="10" y2="10" />
            </svg>
            <span>{formatDisplayDate(draftDate)}</span>
          </button>

          {showCalendar && (
            <div className="ca-calendar-popover">
              <div className="ca-cal-header">
                <button type="button" className="ca-cal-nav-btn" onClick={() => setViewDate(new Date(year, month - 1, 1))}>
                  ‹
                </button>
                <span className="ca-cal-month-title">{MONTH_NAMES[month]} {year}</span>
                <button type="button" className="ca-cal-nav-btn" onClick={() => setViewDate(new Date(year, month + 1, 1))}>
                  ›
                </button>
              </div>

              <div className="ca-cal-weekdays">
                {WEEK_DAYS.map((dayName) => (
                  <span key={dayName} className="ca-cal-weekday">{dayName}</span>
                ))}
              </div>

              <div className="ca-cal-grid">
                {calendarCells.map((day, idx) => {
                  if (!day) return <span key={`empty-${idx}`} className="ca-cal-empty" />;
                  const cellKey = toDateKey(year, month, day);
                  const isSelected = draftDate === cellKey;
                  const isToday = todayKey === cellKey;
                  return (
                    <button
                      key={cellKey}
                      type="button"
                      onClick={() => handleDateClick(day)}
                      className={`ca-cal-day ${isSelected ? 'selected' : ''} ${isToday ? 'today' : ''}`}
                    >
                      {day}
                    </button>
                  );
                })}
              </div>

              <div className="ca-cal-footer">
                <div className="ca-cal-footer-left">
                  <button type="button" onClick={handleSelectToday} className="ca-cal-today-btn">Today</button>
                  <button type="button" onClick={() => setDraftDate('')} className="ca-cal-clear-btn">Clear</button>
                </div>
                <button type="button" onClick={handleApplyFilters} className="ca-cal-apply-btn">Apply</button>
              </div>
            </div>
          )}
        </div>

        <div className="ca-filter-actions">
          <button type="button" onClick={handleApplyFilters} className="ca-btn-apply">Apply</button>
          <button type="button" onClick={handleResetFilters} className="ca-btn-reset">Reset</button>
        </div>
      </div>

      <div className="ca-table-card">
        <div className="ca-table-header">
          <div className="ca-table-title-wrap">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#0066ff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
            </svg>
            <h2 className="ca-table-title">
              Call Activity Logs {appliedFilters.date ? `(${formatDisplayDate(appliedFilters.date)})` : ''}
            </h2>
          </div>

          <button type="button" onClick={handleExportReport} className="ca-export-btn">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#0066ff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="7 10 12 15 17 10" />
              <line x1="12" x2="12" y1="15" y2="3" />
            </svg>
            <span>Export Report</span>
          </button>
        </div>

        <div className="ca-table-scroll">
          <table className="ca-table">
            <thead>
              <tr>
                <th className="ca-th-first">Call ID</th>
                <th>Student Name</th>
                <th>Lead ID</th>
                <th>Mobile</th>
                <th>Telecaller</th>
                <th>Duration</th>
                <th>Outcome</th>
                <th>Call Notes</th>
                <th className="ca-th-last">Timestamp</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="9" className="ca-empty-cell">Loading call logs...</td>
                </tr>
              ) : filteredLogs.length > 0 ? (
                filteredLogs.map((log) => (
                  <tr key={log.id} className="ca-tr">
                    <td className="ca-td ca-td-first ca-td-id">{log.id}</td>
                    <td className="ca-td ca-td-name">{log.studentName}</td>
                    <td className="ca-td ca-td-lead">{log.leadId}</td>
                    <td className="ca-td ca-td-mono">{log.mobile}</td>
                    <td className="ca-td ca-td-tc">{log.telecaller}</td>
                    <td className="ca-td ca-td-duration">{log.duration}</td>
                    <td className="ca-td">
                      <span className={`ca-badge ${getOutcomeClass(log.outcome)}`}>{log.outcome}</span>
                    </td>
                    <td className="ca-td ca-td-notes">
                      <button
                        type="button"
                        onClick={() => openNoteModal(log)}
                        className="ca-btn-reset"
                        style={{ padding: '4px 10px', fontSize: '12px' }}
                      >
                        {log.notes && log.notes !== '-' ? log.notes : 'Add Notes'}
                      </button>
                    </td>
                    <td className="ca-td ca-td-last ca-td-time">{log.timestamp}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="9" className="ca-empty-cell">
                    {appliedFilters.date
                      ? `No call activity logs recorded on ${formatDisplayDate(appliedFilters.date)}.`
                      : 'No call activity logs found in the database yet.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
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