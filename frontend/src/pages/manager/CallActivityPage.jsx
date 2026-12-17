import React, { useState, useRef, useEffect, useCallback } from 'react';
import './CallActivity.css';
import { managerAdminApi } from '../../services/managerAdminApi';

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

const WEEK_DAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

const INITIAL_CALL_LOGS = [
  { id: 'CALL-501', studentName: 'Arun Kumar', leadId: 'AP-1001', mobile: '9876543210', telecaller: 'Keerthana', duration: '4m 12s', outcome: 'Follow-up', notes: 'Interested in B.E CSE; asked for fee structure and hostel details', timestamp: 'Today, 11:15 AM', callDate: '2026-11-20' },
  { id: 'CALL-502', studentName: 'Priya S', leadId: 'AP-1002', mobile: '9786543211', telecaller: 'Manikandan', duration: '6m 45s', outcome: 'Connected', notes: 'Parent confirmed admission counseling visit this Friday', timestamp: 'Today, 10:40 AM', callDate: '2026-11-20' },
  { id: 'CALL-503', studentName: 'Vignesh R', leadId: 'AP-1003', mobile: '9123456789', telecaller: 'Divya', duration: '1m 20s', outcome: 'Not Interested', notes: 'Joined Anna University counseling quota; closed lead', timestamp: 'Today, 09:55 AM', callDate: '2026-11-20' },
  { id: 'CALL-504', studentName: 'Kavya M', leadId: 'AP-1004', mobile: '9876501234', telecaller: 'Suresh', duration: '0m 42s', outcome: 'Busy / No Answer', notes: 'Ringing not answered; scheduled callback for evening', timestamp: 'Yesterday, 04:30 PM', callDate: '2026-11-19' },
  { id: 'CALL-505', studentName: 'Dinesh K', leadId: 'AP-1005', mobile: '9843216780', telecaller: 'Hari', duration: '5m 10s', outcome: 'Follow-up', notes: 'Requested brochure and placement record on WhatsApp', timestamp: 'Yesterday, 02:15 PM', callDate: '2026-11-19' },
  { id: 'CALL-506', studentName: 'Divya S', leadId: 'AP-1006', mobile: '9567812345', telecaller: 'Keerthana', duration: '7m 05s', outcome: 'Connected', notes: 'Scholarship eligibility verified; token advance discussed', timestamp: '18 Nov 2026, 03:20 PM', callDate: '2026-11-18' },
];

function normalizeCallLog(item, idx = 0) {
  return {
    id: item.id || item._id || `CALL-${501 + idx}`,
    studentName: item.studentName || item.student?.name || item.name || 'Student',
    leadId: item.leadId || item.lead?.personalId || item.lead?.id || '-',
    mobile: item.mobile || item.phone || item.student?.mobile || '',
    telecaller: item.telecallerName || item.telecaller?.fullName || item.telecaller?.name || item.telecaller || '-',
    duration: item.duration || '0m 00s',
    outcome: item.outcome || item.status || 'Connected',
    notes: item.notes || item.remarks || '-',
    timestamp: item.timestamp || item.createdAt || '-',
    callDate: item.callDate || (item.createdAt ? String(item.createdAt).slice(0, 10) : ''),
  };
}

export default function CallActivityPage() {
  const [callLogs, setCallLogs] = useState(INITIAL_CALL_LOGS);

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

  const fetchCallLogs = useCallback(async (params = {}) => {
    try {
      const res = await managerAdminApi.getCallActivity(params);
      const list = Array.isArray(res) ? res : res?.logs || res?.calls || res?.data || [];
      if (list.length > 0) {
        setCallLogs(list.map((item, idx) => normalizeCallLog(item, idx)));
      }
    } catch {
      // Fallback to initial call logs
    }
  }, []);

  useEffect(() => {
    fetchCallLogs();
  }, [fetchCallLogs]);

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

  const filteredLogs = callLogs.filter((item) => {
    const query = appliedFilters.search.toLowerCase();
    const matchesSearch =
      !query ||
      item.studentName.toLowerCase().includes(query) ||
      item.leadId.toLowerCase().includes(query) ||
      item.id.toLowerCase().includes(query) ||
      item.mobile.includes(query);

    const matchesTelecaller =
      appliedFilters.telecaller === 'All Telecallers' || item.telecaller === appliedFilters.telecaller;

    const matchesOutcome =
      appliedFilters.outcome === 'All Outcomes' || item.outcome === appliedFilters.outcome;

    const matchesDate =
      !appliedFilters.date || item.callDate === appliedFilters.date;

    return matchesSearch && matchesTelecaller && matchesOutcome && matchesDate;
  });

  const getOutcomeClass = (outcome) => {
    switch (outcome) {
      case 'Connected':
        return 'connected';
      case 'Follow-up':
        return 'followup';
      case 'Not Interested':
        return 'not-interested';
      default:
        return 'busy';
    }
  };

  const isFiltered = Boolean(
    appliedFilters.search ||
    appliedFilters.telecaller !== 'All Telecallers' ||
    appliedFilters.outcome !== 'All Outcomes' ||
    appliedFilters.date
  );

  const totalCallsCount = isFiltered ? filteredLogs.length : 892;
  const connectedCount = isFiltered ? filteredLogs.filter((l) => l.outcome === 'Connected').length : 654;
  const followUpCount = isFiltered ? filteredLogs.filter((l) => l.outcome === 'Follow-up').length : 186;
  const notInterestedCount = isFiltered ? filteredLogs.filter((l) => l.outcome === 'Not Interested').length : 52;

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
          <option value="All Telecallers">All Telecallers</option>
          <option value="Keerthana">Keerthana</option>
          <option value="Manikandan">Manikandan</option>
          <option value="Divya">Divya</option>
          <option value="Suresh">Suresh</option>
          <option value="Hari">Hari</option>
        </select>

        <select
          value={draftOutcome}
          onChange={(e) => setDraftOutcome(e.target.value)}
          className="ca-select"
        >
          <option value="All Outcomes">All Outcomes</option>
          <option value="Connected">Connected</option>
          <option value="Follow-up">Follow-up</option>
          <option value="Not Interested">Not Interested</option>
          <option value="Busy / No Answer">Busy / No Answer</option>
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
                <button
                  type="button"
                  className="ca-cal-nav-btn"
                  onClick={() => setViewDate(new Date(year, month - 1, 1))}
                >
                  ‹
                </button>
                <span className="ca-cal-month-title">
                  {MONTH_NAMES[month]} {year}
                </span>
                <button
                  type="button"
                  className="ca-cal-nav-btn"
                  onClick={() => setViewDate(new Date(year, month + 1, 1))}
                >
                  ›
                </button>
              </div>

              <div className="ca-cal-weekdays">
                {WEEK_DAYS.map((dayName) => (
                  <span key={dayName} className="ca-cal-weekday">
                    {dayName}
                  </span>
                ))}
              </div>

              <div className="ca-cal-grid">
                {calendarCells.map((day, idx) => {
                  if (!day) {
                    return <span key={`empty-${idx}`} className="ca-cal-empty" />;
                  }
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
                  <button
                    type="button"
                    onClick={handleSelectToday}
                    className="ca-cal-today-btn"
                  >
                    Today
                  </button>
                  <button
                    type="button"
                    onClick={() => setDraftDate('')}
                    className="ca-cal-clear-btn"
                  >
                    Clear
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleApplyFilters}
                  className="ca-cal-apply-btn"
                >
                  Apply
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="ca-filter-actions">
          <button
            type="button"
            onClick={handleApplyFilters}
            className="ca-btn-apply"
          >
            Apply
          </button>
          <button
            type="button"
            onClick={handleResetFilters}
            className="ca-btn-reset"
          >
            Reset
          </button>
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

          <button
            type="button"
            onClick={() => alert('Exporting Call Activity Report...')}
            className="ca-export-btn"
          >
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
              {filteredLogs.length > 0 ? (
                filteredLogs.map((log) => (
                  <tr key={log.id} className="ca-tr">
                    <td className="ca-td ca-td-first ca-td-id">{log.id}</td>
                    <td className="ca-td ca-td-name">{log.studentName}</td>
                    <td className="ca-td ca-td-lead">{log.leadId}</td>
                    <td className="ca-td ca-td-mono">{log.mobile}</td>
                    <td className="ca-td ca-td-tc">{log.telecaller}</td>
                    <td className="ca-td ca-td-duration">{log.duration}</td>
                    <td className="ca-td">
                      <span className={`ca-badge ${getOutcomeClass(log.outcome)}`}>
                        {log.outcome}
                      </span>
                    </td>
                    <td className="ca-td ca-td-notes">{log.notes}</td>
                    <td className="ca-td ca-td-last ca-td-time">{log.timestamp}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="9" className="ca-empty-cell">
                    {appliedFilters.date
                      ? `No call activity logs recorded on ${formatDisplayDate(appliedFilters.date)}.`
                      : 'No call activity logs found matching your filters.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}