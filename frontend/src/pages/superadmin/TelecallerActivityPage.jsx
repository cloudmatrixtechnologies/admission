import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import './TelecallerActivity.css';
import { reportApi } from '../../services/reportApi';

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

const WEEK_DAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

// Toggle to true only if testing offline without backend /api/reports
const USE_DUMMY_API = false;

const DUMMY_LEADS_FOR_ACTIVITY = [
  {
    _id: '67501a000000000000000101',
    assignedTelecaller: { _id: 'TC-101', name: 'Keerthana', isActive: true },
    status: 'converted',
    callStatus: 'connected',
    assignedAt: '2026-11-26T09:00:00.000Z',
    updatedAt: '2026-11-26T14:00:00.000Z',
    followUps: [
      { followUpDate: '2026-11-26T16:00:00.000Z', status: 'pending', notes: 'Fee call' },
    ],
  },
  {
    _id: '67501a000000000000000102',
    assignedTelecaller: { _id: 'TC-101', name: 'Keerthana', isActive: true },
    status: 'follow_up',
    callStatus: 'follow_up_required',
    assignedAt: '2026-11-26T10:00:00.000Z',
    updatedAt: '2026-11-26T12:00:00.000Z',
    followUps: [
      { followUpDate: '2026-11-26T17:30:00.000Z', status: 'pending', notes: 'Call back' },
    ],
  },
  {
    _id: '67501a000000000000000103',
    assignedTelecaller: { _id: 'TC-101', name: 'Keerthana', isActive: true },
    status: 'assigned',
    callStatus: 'not_called',
    assignedAt: '2026-11-26T11:00:00.000Z',
    updatedAt: '2026-11-26T11:00:00.000Z',
    followUps: [],
  },
  {
    _id: '67501a000000000000000104',
    assignedTelecaller: { _id: 'TC-102', name: 'Manikandan', isActive: true },
    status: 'converted',
    callStatus: 'interested',
    assignedAt: '2026-11-26T09:30:00.000Z',
    updatedAt: '2026-11-26T15:00:00.000Z',
    followUps: [
      { followUpDate: '2026-11-26T18:00:00.000Z', status: 'pending', notes: 'Document check' },
    ],
  },
  {
    _id: '67501a000000000000000105',
    assignedTelecaller: { _id: 'TC-102', name: 'Manikandan', isActive: true },
    status: 'contacted',
    callStatus: 'called',
    assignedAt: '2026-11-26T10:30:00.000Z',
    updatedAt: '2026-11-26T11:15:00.000Z',
    followUps: [],
  },
  {
    _id: '67501a000000000000000106',
    assignedTelecaller: { _id: 'TC-103', name: 'Divya', isActive: true },
    status: 'follow_up',
    callStatus: 'follow_up_required',
    assignedAt: '2026-11-25T09:00:00.000Z',
    updatedAt: '2026-11-25T13:00:00.000Z',
    followUps: [
      { followUpDate: '2026-11-25T16:00:00.000Z', status: 'pending', notes: 'Parent call' },
    ],
  },
  {
    _id: '67501a000000000000000107',
    assignedTelecaller: { _id: 'TC-104', name: 'Suresh', isActive: false },
    status: 'closed',
    callStatus: 'not_connected',
    assignedAt: '2026-11-24T09:00:00.000Z',
    updatedAt: '2026-11-24T10:00:00.000Z',
    followUps: [],
  },
];

const COMPLETED_CALL_STATUSES = new Set([
  'called',
  'connected',
  'interested',
  'not_interested',
]);
const PENDING_CALL_STATUSES = new Set([
  'not_called',
  'not_connected',
  'follow_up_required',
]);
const CONVERTED_LEAD_STATUSES = new Set(['converted', 'accepted']);

function toDateKeyFromValue(val) {
  if (!val) return '';
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return String(val).slice(0, 10);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function normalizeActivityData(items, filterDate = '') {
  if (!Array.isArray(items) || items.length === 0) return [];

  const looksLikePerformanceReport =
    'totalLeads' in items[0] || 'telecallerName' in items[0];

  if (looksLikePerformanceReport) {
    return items.map((row, idx) => {
      const totalLeads = Number(row.totalLeads ?? 0);
      const convertedLeads = Number(row.convertedLeads ?? 0);
      const completed =
        Number(row.interestedLeads ?? 0) +
        Number(row.acceptedLeads ?? 0) +
        Number(row.rejectedLeads ?? 0) +
        convertedLeads;
      const pending = Math.max(totalLeads - completed, 0);
      const rate =
        totalLeads > 0 ? `${Math.round((convertedLeads / totalLeads) * 100)}%` : '0%';

      return {
        id: row.telecallerId || row._id || `TC-${idx + 1}`,
        name: row.telecallerName || 'Unassigned',
        mobile: row.telecallerMobile || '',
        date: filterDate || toDateKeyFromValue(row.date || row.updatedAt),
        assigned: totalLeads,
        completed,
        pending,
        followUpToday: Number(row.followUpLeads ?? row.totalFollowUps ?? 0),
        conversion: rate,
        status: row.isActive === false ? 'Inactive' : 'Active',
        raw: row,
      };
    });
  }

  const looksLikeAggregatedRow =
    'assigned' in items[0] || 'completed' in items[0] || 'followUpToday' in items[0];

  if (looksLikeAggregatedRow) {
    return items.map((row, idx) => {
      const tcObj =
        typeof row.assignedTelecaller === 'object' && row.assignedTelecaller !== null
          ? row.assignedTelecaller
          : null;
      const activityStatus =
        row.activityStatus ||
        (row.status === 'Active' || row.status === 'Inactive'
          ? row.status
          : tcObj?.isActive === false
          ? 'Inactive'
          : 'Active');

      return {
        id: tcObj?._id || row.assignedTelecallerId || row.id || `TC-${idx + 1}`,
        name: tcObj?.name || row.name || 'Unknown',
        date: toDateKeyFromValue(row.date || row.assignedAt || row.updatedAt) || filterDate,
        assigned: Number(row.assigned ?? 0),
        completed: Number(row.completed ?? 0),
        pending: Number(row.pending ?? 0),
        followUpToday: Number(row.followUpToday ?? 0),
        conversion:
          typeof row.conversion === 'number'
            ? `${row.conversion}%`
            : row.conversion || '0%',
        status: activityStatus,
        raw: row,
      };
    });
  }

  const groupedMap = new Map();

  items.forEach((lead) => {
    const tc =
      typeof lead.assignedTelecaller === 'object' && lead.assignedTelecaller !== null
        ? lead.assignedTelecaller
        : null;
    const tcId =
      tc?._id ||
      (typeof lead.assignedTelecaller === 'string' ? lead.assignedTelecaller : 'unassigned');
    const tcName = tc?.name || 'Unassigned';
    const dateKey = toDateKeyFromValue(lead.assignedAt || lead.updatedAt || lead.createdAt);
    const groupKey = `${tcId}__${dateKey}`;

    if (!groupedMap.has(groupKey)) {
      groupedMap.set(groupKey, {
        id: tcId,
        name: tcName,
        date: dateKey,
        assigned: 0,
        completed: 0,
        pending: 0,
        followUpToday: 0,
        convertedCount: 0,
        status: tc?.isActive === false ? 'Inactive' : 'Active',
        leads: [],
      });
    }

    const entry = groupedMap.get(groupKey);
    entry.assigned += 1;
    entry.leads.push(lead);

    const callStatus = lead.callStatus || 'not_called';
    if (COMPLETED_CALL_STATUSES.has(callStatus)) {
      entry.completed += 1;
    } else if (PENDING_CALL_STATUSES.has(callStatus)) {
      entry.pending += 1;
    }

    if (CONVERTED_LEAD_STATUSES.has(lead.status)) {
      entry.convertedCount += 1;
    }

    const followUps = Array.isArray(lead.followUps) ? lead.followUps : [];
    const matchingFollowUps = followUps.filter(
      (f) =>
        f.status === 'pending' &&
        (!dateKey || toDateKeyFromValue(f.followUpDate) === dateKey)
    );
    entry.followUpToday += matchingFollowUps.length;
  });

  return Array.from(groupedMap.values()).map((entry) => ({
    id: entry.id,
    name: entry.name,
    date: entry.date,
    assigned: entry.assigned,
    completed: entry.completed,
    pending: entry.pending,
    followUpToday: entry.followUpToday,
    conversion:
      entry.assigned > 0
        ? `${Math.round((entry.convertedCount / entry.assigned) * 100)}%`
        : '0%',
    status: entry.status,
    raw: entry,
  }));
}

async function fetchTelecallerActivityFromApi(filters = {}) {
  const params = {};
  if (filters.date) {
    params.startDate = `${filters.date}T00:00:00.000Z`;
    params.endDate = `${filters.date}T23:59:59.999Z`;
  }

  const { report } = await reportApi.getTelecallerPerformance(params);
  const list = Array.isArray(report) ? report : [];
  return normalizeActivityData(list, filters.date || '');
}

export default function TelecallerActivityPage() {
  const [activities, setActivities] = useState(() =>
    USE_DUMMY_API ? normalizeActivityData(DUMMY_LEADS_FOR_ACTIVITY) : []
  );
  const [loading, setLoading] = useState(!USE_DUMMY_API);
  const [errorMsg, setErrorMsg] = useState('');
  const [selectedActivity, setSelectedActivity] = useState(null);

  const [draftSearch, setDraftSearch] = useState('');
  const [draftTelecaller, setDraftTelecaller] = useState('All');
  const [draftStatus, setDraftStatus] = useState('All');
  const [draftDate, setDraftDate] = useState('');

  const [appliedFilters, setAppliedFilters] = useState({
    search: '',
    telecaller: 'All',
    status: 'All',
    date: '',
  });

  const [showCalendar, setShowCalendar] = useState(false);
  const [viewDate, setViewDate] = useState(() => new Date());
  const calendarRef = useRef(null);

  const loadActivities = useCallback(async (dateFilter = '') => {
    if (USE_DUMMY_API) {
      setActivities(normalizeActivityData(DUMMY_LEADS_FOR_ACTIVITY, dateFilter));
      setLoading(false);
      setErrorMsg('');
      return;
    }

    setLoading(true);
    setErrorMsg('');
    try {
      const apiData = await fetchTelecallerActivityFromApi({ date: dateFilter });
      setActivities(apiData);
    } catch (err) {
      setErrorMsg(err.message || 'Failed to load telecaller activity');
      setActivities([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadActivities(appliedFilters.date);
  }, [appliedFilters.date, loadActivities]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (calendarRef.current && !calendarRef.current.contains(event.target)) {
        setShowCalendar(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const telecallerOptions = useMemo(() => {
    const set = new Set(
      activities.map((a) => a.name).filter((n) => n && n !== 'Unassigned')
    );
    return ['All', ...Array.from(set)];
  }, [activities]);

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
    setAppliedFilters({
      search: draftSearch.trim(),
      telecaller: draftTelecaller,
      status: draftStatus,
      date: draftDate,
    });
    setShowCalendar(false);
  };

  const handleResetFilters = () => {
    setDraftSearch('');
    setDraftTelecaller('All');
    setDraftStatus('All');
    setDraftDate('');
    setAppliedFilters({
      search: '',
      telecaller: 'All',
      status: 'All',
      date: '',
    });
    setShowCalendar(false);
  };

  const filteredActivities = activities.filter((item) => {
    const q = appliedFilters.search.toLowerCase();
    const matchesSearch =
      !q ||
      item.name?.toLowerCase().includes(q) ||
      String(item.id)?.toLowerCase().includes(q);
    const matchesTelecaller =
      appliedFilters.telecaller === 'All' || item.name === appliedFilters.telecaller;
    const matchesStatus =
      appliedFilters.status === 'All' || item.status === appliedFilters.status;
    const matchesDate =
      !appliedFilters.date || !item.date || item.date === appliedFilters.date;

    return matchesSearch && matchesTelecaller && matchesStatus && matchesDate;
  });

  const totalTelecallers = filteredActivities.length;
  const totalAssigned = filteredActivities.reduce((sum, item) => sum + (item.assigned || 0), 0);
  const totalCompleted = filteredActivities.reduce((sum, item) => sum + (item.completed || 0), 0);
  const totalPendingFollowups = filteredActivities.reduce((sum, item) => sum + (item.followUpToday || 0), 0);

  const today = new Date();
  const todayKey = toDateKey(today.getFullYear(), today.getMonth(), today.getDate());

  const handleExportCsv = () => {
    const headers = [
      'S.No', 'Telecaller Name', 'Date', 'Assigned Leads',
      'Completed Calls', 'Pending', 'Follow-up Today', 'Conversion', 'Status'
    ];
    const rows = filteredActivities.map((r, idx) => [
      idx + 1, `"${r.name}"`, r.date || '-', r.assigned,
      r.completed, r.pending, r.followUpToday, r.conversion, r.status
    ]);
    const csv = [headers, ...rows].map((row) => row.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'telecaller-activity.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="ta-container">
      <div className="dashboard-header-box">
        <h1 className="ta-title">Telecaller Activity</h1>
        <p className="ta-breadcrumb">Admizan Panel / Super Admin / Telecaller Activity</p>
      </div>

      {/* 4 Metrics Cards */}
      <div className="ta-metrics-grid">
        <div className="ta-metric-card">
          <div>
            <p className="ta-metric-label">Total Telecallers</p>
            <h3 className="ta-metric-val">{totalTelecallers}</h3>
          </div>
          <div className="ta-metric-icon icon-blue">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
              <circle cx="9" cy="7" r="4" />
            </svg>
          </div>
        </div>

        <div className="ta-metric-card">
          <div>
            <p className="ta-metric-label">Assigned Leads</p>
            <h3 className="ta-metric-val">{totalAssigned}</h3>
          </div>
          <div className="ta-metric-icon icon-sky">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72" />
            </svg>
          </div>
        </div>

        <div className="ta-metric-card">
          <div>
            <p className="ta-metric-label">Completed Calls</p>
            <h3 className="ta-metric-val">{totalCompleted}</h3>
          </div>
          <div className="ta-metric-icon icon-green">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
              <polyline points="22 4 12 14.01 9 11.01" />
            </svg>
          </div>
        </div>

        <div className="ta-metric-card">
          <div>
            <p className="ta-metric-label">Pending Follow-ups</p>
            <h3 className="ta-metric-val">{totalPendingFollowups}</h3>
          </div>
          <div className="ta-metric-icon icon-amber">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="10" />
              <polyline points="12 6 12 12 16 14" />
            </svg>
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="ta-filter-bar">
        <div className="ta-filter-left">
          <div className="ta-filter-group">
            <span className="ta-filter-label">Search</span>
            <div className="ta-search-box">
              <input
                type="text"
                value={draftSearch}
                onChange={(e) => setDraftSearch(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleApplyFilters()}
                placeholder="Search telecaller..."
                className="ta-search-input"
              />
            </div>
          </div>

          <div className="ta-filter-group">
            <span className="ta-filter-label">Telecaller</span>
            <select
              value={draftTelecaller}
              onChange={(e) => setDraftTelecaller(e.target.value)}
              className="ta-select"
            >
              {telecallerOptions.map((tc) => (
                <option key={tc} value={tc}>{tc}</option>
              ))}
            </select>
          </div>

          <div className="ta-filter-group">
            <span className="ta-filter-label">Status</span>
            <select
              value={draftStatus}
              onChange={(e) => setDraftStatus(e.target.value)}
              className="ta-select"
            >
              <option value="All">All</option>
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
            </select>
          </div>

          <div className="ta-filter-group">
            <span className="ta-filter-label">Date</span>
            <div className="ta-date-wrapper" ref={calendarRef}>
              <button
                type="button"
                onClick={() => setShowCalendar((prev) => !prev)}
                className={`ta-date-btn ${draftDate ? 'active' : ''}`}
              >
                <span>{formatDisplayDate(draftDate)}</span>
              </button>

              {showCalendar && (
                <div className="ta-calendar-popover">
                  <div className="ta-cal-header">
                    <button type="button" className="ta-cal-nav-btn" onClick={() => setViewDate(new Date(year, month - 1, 1))}>‹</button>
                    <span className="ta-cal-month-title">{MONTH_NAMES[month]} {year}</span>
                    <button type="button" className="ta-cal-nav-btn" onClick={() => setViewDate(new Date(year, month + 1, 1))}>›</button>
                  </div>
                  <div className="ta-cal-weekdays">
                    {WEEK_DAYS.map((d) => <span key={d} className="ta-cal-weekday">{d}</span>)}
                  </div>
                  <div className="ta-cal-grid">
                    {calendarCells.map((day, idx) => {
                      if (!day) return <span key={`empty-${idx}`} className="ta-cal-empty" />;
                      const cellKey = toDateKey(year, month, day);
                      return (
                        <button
                          key={cellKey}
                          type="button"
                          onClick={() => handleDateClick(day)}
                          className={`ta-cal-day ${draftDate === cellKey ? 'selected' : ''} ${todayKey === cellKey ? 'today' : ''}`}
                        >
                          {day}
                        </button>
                      );
                    })}
                  </div>
                  <div className="ta-cal-footer">
                    <div className="ta-cal-footer-left">
                      <button type="button" onClick={handleSelectToday} className="ta-cal-today-btn">Today</button>
                      <button type="button" onClick={() => setDraftDate('')} className="ta-cal-clear-btn">Clear</button>
                    </div>
                    <button type="button" onClick={handleApplyFilters} className="ta-cal-apply-btn">Apply</button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="ta-filter-actions">
          <button type="button" onClick={handleApplyFilters} className="ta-apply-btn">Apply</button>
          <button type="button" onClick={handleResetFilters} className="ta-reset-btn">Reset</button>
        </div>
      </div>

      {/* Table Card */}
      <div className="ta-table-card">
        <div className="ta-table-header">
          <div className="ta-table-title-wrap">
            <h2 className="ta-table-title">
              Telecaller Performance {appliedFilters.date ? `(${formatDisplayDate(appliedFilters.date)})` : ''}
            </h2>
          </div>
          <button type="button" onClick={handleExportCsv} className="ta-export-btn">
            <span>Export</span>
          </button>
        </div>

        <div className="ta-table-scroll">
          <table className="ta-table">
            <thead>
              <tr>
                <th>S.No</th>
                <th>Telecaller Name</th>
                <th>Assigned Leads</th>
                <th>Completed Calls</th>
                <th>Pending</th>
                <th>Follow-up Today</th>
                <th>Conversion</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="9" className="ta-loading-cell">Loading telecaller activity...</td>
                </tr>
              ) : errorMsg ? (
                <tr>
                  <td colSpan="9" className="ta-loading-cell">{errorMsg}</td>
                </tr>
              ) : (
                filteredActivities.map((row, idx) => (
                  <tr key={`${row.id}-${row.date}-${idx}`}>
                    <td>{idx + 1}</td>
                    <td className="ta-td-name">{row.name}</td>
                    <td>{row.assigned}</td>
                    <td>{row.completed}</td>
                    <td>{row.pending}</td>
                    <td>{row.followUpToday}</td>
                    <td>{row.conversion}</td>
                    <td>
                      <span className={`ta-status-badge ${(row.status || 'Active').toLowerCase()}`}>
                        {row.status}
                      </span>
                    </td>
                    <td>
                      <button type="button" className="ta-view-btn" onClick={() => setSelectedActivity(row)}>
                        View
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {!loading && !errorMsg && filteredActivities.length === 0 && (
          <div className="ta-empty-box">
            <p className="ta-empty-title">
              {appliedFilters.date
                ? `No telecaller work recorded on ${formatDisplayDate(appliedFilters.date)}`
                : 'No telecaller activity recorded yet'}
            </p>
          </div>
        )}
      </div>

      {selectedActivity && (
        <div className="ta-modal-backdrop" onClick={() => setSelectedActivity(null)}>
          <div className="ta-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="ta-modal-header">
              <h3 className="ta-modal-title">{selectedActivity.name} — Activity Details</h3>
              <button type="button" className="ta-modal-close-x" onClick={() => setSelectedActivity(null)}>✕</button>
            </div>
            <div className="ta-modal-row"><span>Date</span><strong>{selectedActivity.date || '-'}</strong></div>
            <div className="ta-modal-row"><span>Assigned Leads</span><strong>{selectedActivity.assigned}</strong></div>
            <div className="ta-modal-row"><span>Completed Calls</span><strong>{selectedActivity.completed}</strong></div>
            <div className="ta-modal-row"><span>Pending</span><strong>{selectedActivity.pending}</strong></div>
            <div className="ta-modal-row"><span>Follow-up Today</span><strong>{selectedActivity.followUpToday}</strong></div>
            <div className="ta-modal-row"><span>Conversion</span><strong>{selectedActivity.conversion}</strong></div>
            <div className="ta-modal-row">
              <span>Status</span>
              <span className={`ta-status-badge ${(selectedActivity.status || 'Active').toLowerCase()}`}>
                {selectedActivity.status}
              </span>
            </div>
            <button type="button" className="ta-modal-btn" onClick={() => setSelectedActivity(null)}>Close</button>
          </div>
        </div>
      )}
    </div>
  );
}