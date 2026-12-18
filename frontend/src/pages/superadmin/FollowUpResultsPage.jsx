import React, { useState, useRef, useEffect, useMemo } from 'react';
import './FollowUpResults.css';

// Backend API connect aanadhum indha toggle-ai false-aaga maathavum
const USE_DUMMY_API = true;

// Backend Lead + followUps schema structure-kku yetha dummy data
export const DUMMY_FOLLOWUP_RESULTS = [
  {
    _id: '67501a000000000000000001',
    id: 'L-1001',
    student: { name: 'Arun Kumar', mobile: '9876543210' },
    assignedTelecaller: { _id: 'TC-01', name: 'Keerthana' },
    status: 'interested',
    reviewRemarks: 'Asked for B.E. CSE fee details',
    followUps: [
      {
        _id: 'FU-1',
        followUpDate: '2026-11-28T10:00:00.000Z',
        notes: 'Asked for B.E. CSE fee details',
        status: 'pending',
        createdAt: '2026-11-25T10:00:00.000Z',
      },
    ],
  },
  {
    _id: '67501a000000000000000002',
    id: 'L-1002',
    student: { name: 'Priya S', mobile: '9786543211' },
    assignedTelecaller: { _id: 'TC-02', name: 'Manikandan' },
    status: 'follow_up',
    reviewRemarks: 'Will confirm with parents',
    followUps: [
      {
        _id: 'FU-2',
        followUpDate: '2026-11-27T10:00:00.000Z',
        notes: 'Will confirm with parents',
        status: 'pending',
        createdAt: '2026-11-24T10:00:00.000Z',
      },
    ],
  },
  {
    _id: '67501a000000000000000003',
    id: 'L-1003',
    student: { name: 'Vignesh R', mobile: '9123456789' },
    assignedTelecaller: { _id: 'TC-03', name: 'Divya' },
    status: 'not_interested',
    reviewRemarks: 'Joined another institution',
    followUps: [
      {
        _id: 'FU-3',
        followUpDate: '2026-11-23T10:00:00.000Z',
        notes: 'Joined another institution',
        status: 'completed',
        createdAt: '2026-11-23T10:00:00.000Z',
      },
    ],
  },
  {
    _id: '67501a000000000000000004',
    id: 'L-1004',
    student: { name: 'Kavya M', mobile: '9876501234' },
    assignedTelecaller: { _id: 'TC-01', name: 'Keerthana' },
    status: 'converted',
    reviewRemarks: 'Admission confirmed',
    followUps: [
      {
        _id: 'FU-4',
        followUpDate: '2026-11-29T10:00:00.000Z',
        notes: 'Admission confirmed',
        status: 'completed',
        createdAt: '2026-11-26T10:00:00.000Z',
      },
    ],
  },
  {
    _id: '67501a000000000000000005',
    id: 'L-1005',
    student: { name: 'Dinesh K', mobile: '9843216780' },
    assignedTelecaller: { _id: 'TC-04', name: 'Suresh' },
    status: 'follow_up',
    reviewRemarks: 'Requested scholarship info',
    followUps: [
      {
        _id: 'FU-5',
        followUpDate: '2026-11-27T10:00:00.000Z',
        notes: 'Requested scholarship info',
        status: 'pending',
        createdAt: '2026-11-22T10:00:00.000Z',
      },
    ],
  },
  {
    _id: '67501a000000000000000006',
    id: 'L-1006',
    student: { name: 'Divya S', mobile: '9954321098' },
    assignedTelecaller: { _id: 'TC-02', name: 'Manikandan' },
    status: 'converted',
    reviewRemarks: 'Documents verified',
    followUps: [
      {
        _id: 'FU-6',
        followUpDate: null,
        notes: 'Documents verified',
        status: 'completed',
        createdAt: '2026-11-26T10:00:00.000Z',
      },
    ],
  },
];

const STATUS_LABELS = {
  new: 'New',
  assigned: 'Assigned',
  contacted: 'Contacted',
  interested: 'Interested',
  not_interested: 'Not Interested',
  follow_up: 'Follow Up',
  shared: 'Shared',
  under_review: 'Under Review',
  accepted: 'Accepted',
  rejected: 'Rejected',
  re_requested: 'Re-Requested',
  converted: 'Converted',
  closed: 'Closed',
};

const CONVERTED_STATUSES = new Set(['converted', 'accepted']);
const IN_FOLLOWUP_STATUSES = new Set([
  'follow_up',
  'assigned',
  'contacted',
  'shared',
  'under_review',
  're_requested',
]);
const NOT_INTERESTED_STATUSES = new Set(['not_interested', 'rejected', 'closed']);

function toIsoDateKey(val) {
  if (!val) return '';
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return String(val).slice(0, 10);
  return d.toISOString().slice(0, 10);
}

function normalizeFollowUpLead(record) {
  const student =
    typeof record.student === 'object' && record.student !== null ? record.student : {};
  const telecallerObj =
    typeof record.assignedTelecaller === 'object' && record.assignedTelecaller !== null
      ? record.assignedTelecaller
      : null;

  const followUps = Array.isArray(record.followUps) ? record.followUps : [];
  const sortedFollowUps = [...followUps].sort(
    (a, b) => new Date(b.createdAt || b.followUpDate || 0) - new Date(a.createdAt || a.followUpDate || 0)
  );
  const latestFollowUp = sortedFollowUps[0] || {};
  const pendingFollowUp =
    followUps.find((f) => f.status === 'pending' && f.followUpDate) || latestFollowUp;

  const lastFollowUpRaw =
    latestFollowUp.createdAt || record.lastFollowUp || record.updatedAt || '';
  const nextFollowUpRaw =
    pendingFollowUp.followUpDate || record.nextFollowUp || '';

  const remarks =
    latestFollowUp.notes ||
    record.reviewRemarks ||
    record.remarks ||
    record.history?.[record.history.length - 1]?.remarks ||
    '-';

  return {
    _id: record._id || record.id,
    followUpId: latestFollowUp._id || record.id || '',
    leadId: record.leadId || record.id || student.personalId || record._id || 'N/A',
    student: student.name || record.student || 'N/A',
    mobile:
      student.mobile || student.phone || student.contactNumber || record.mobile || 'N/A',
    telecaller:
      telecallerObj?.name ||
      (typeof record.assignedTelecaller === 'string'
        ? record.assignedTelecaller
        : record.telecaller || 'Unassigned'),
    lastFollowUp: toIsoDateKey(lastFollowUpRaw),
    nextFollowUp: toIsoDateKey(nextFollowUpRaw),
    followUpItemStatus: latestFollowUp.status || 'pending',
    status: record.status || 'follow_up',
    remarks,
    original: record,
  };
}

// Backend API ready aana udane indha function-la unga real API endpoint-ai podavum
async function fetchFollowUpResultsFromApi() {
  const response = await fetch('/api/super-admin/follow-up-results');
  if (!response.ok) {
    throw new Error('Failed to fetch follow-up results');
  }
  const result = await response.json();
  const list = Array.isArray(result) ? result : result.data || [];
  return list.map(normalizeFollowUpLead);
}

export default function FollowUpResultsPage() {
  const [results, setResults] = useState(() =>
    USE_DUMMY_API ? DUMMY_FOLLOWUP_RESULTS.map(normalizeFollowUpLead) : []
  );
  const [loading, setLoading] = useState(!USE_DUMMY_API);
  const [selectedRecord, setSelectedRecord] = useState(null);

  // Draft Filter States
  const [draftSearch, setDraftSearch] = useState('');
  const [draftTelecaller, setDraftTelecaller] = useState('All');
  const [draftStatus, setDraftStatus] = useState('All');
  const [draftDate, setDraftDate] = useState('');

  // Applied Filter States
  const [appliedFilters, setAppliedFilters] = useState({
    search: '',
    telecaller: 'All',
    status: 'All',
    date: '',
  });

  // Date Popover
  const [showDatePopover, setShowDatePopover] = useState(false);
  const datePopoverRef = useRef(null);

  useEffect(() => {
    if (USE_DUMMY_API) {
      setResults(DUMMY_FOLLOWUP_RESULTS.map(normalizeFollowUpLead));
      setLoading(false);
      return;
    }

    let isMounted = true;
    setLoading(true);
    fetchFollowUpResultsFromApi()
      .then((apiData) => {
        if (isMounted) setResults(apiData);
      })
      .catch(() => {
        if (isMounted) setResults([]);
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (datePopoverRef.current && !datePopoverRef.current.contains(event.target)) {
        setShowDatePopover(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const telecallerOptions = useMemo(() => {
    const set = new Set(
      results.map((r) => r.telecaller).filter((t) => t && t !== 'Unassigned')
    );
    return ['All', ...Array.from(set)];
  }, [results]);

  const formatDisplayDate = (dateStr) => {
    if (!dateStr || dateStr === '-') return dateStr || '-';
    const parts = dateStr.split('-').map(Number);
    if (parts.length !== 3) return dateStr;
    const [y, m, d] = parts;
    return new Date(y, m - 1, d).toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  };

  const formatStatusLabel = (status) =>
    STATUS_LABELS[status] || status.replaceAll('_', ' ');

  const handleApply = () => {
    setAppliedFilters({
      search: draftSearch.trim(),
      telecaller: draftTelecaller,
      status: draftStatus,
      date: draftDate,
    });
    setShowDatePopover(false);
  };

  const handleReset = () => {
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
    setShowDatePopover(false);
  };

  const filteredResults = results.filter((item) => {
    const q = appliedFilters.search.toLowerCase();
    const matchesSearch =
      !q ||
      String(item.student).toLowerCase().includes(q) ||
      String(item.mobile).toLowerCase().includes(q) ||
      String(item.leadId).toLowerCase().includes(q);

    const matchesTelecaller =
      appliedFilters.telecaller === 'All' || item.telecaller === appliedFilters.telecaller;

    const matchesStatus =
      appliedFilters.status === 'All' || item.status === appliedFilters.status;

    const matchesDate =
      !appliedFilters.date ||
      item.lastFollowUp === appliedFilters.date ||
      item.nextFollowUp === appliedFilters.date;

    return matchesSearch && matchesTelecaller && matchesStatus && matchesDate;
  });

  const totalFollowUps = filteredResults.length;
  const convertedCount = filteredResults.filter((r) =>
    CONVERTED_STATUSES.has(r.status)
  ).length;
  const inFollowUpCount = filteredResults.filter((r) =>
    IN_FOLLOWUP_STATUSES.has(r.status)
  ).length;
  const notInterestedCount = filteredResults.filter((r) =>
    NOT_INTERESTED_STATUSES.has(r.status)
  ).length;

  const calcPercent = (count) =>
    totalFollowUps === 0 ? '0.0%' : `${((count / totalFollowUps) * 100).toFixed(1)}%`;

  const getStatusBadgeClass = (status) => {
    if (CONVERTED_STATUSES.has(status)) return 'converted';
    if (IN_FOLLOWUP_STATUSES.has(status)) return 'in-follow-up';
    if (status === 'interested') return 'interested';
    return 'not-interested';
  };

  const handleExportCsv = () => {
    const headers = [
      'S.No',
      'Lead ID',
      'Student Name',
      'Mobile Number',
      'Assigned To',
      'Last Follow-up',
      'Next Follow-up',
      'Status',
      'Remarks',
    ];
    const rows = filteredResults.map((r, idx) => [
      idx + 1,
      r.leadId,
      r.student,
      r.mobile,
      r.telecaller,
      r.lastFollowUp || '-',
      r.nextFollowUp || '-',
      formatStatusLabel(r.status),
      `"${(r.remarks || '').replace(/"/g, '""')}"`,
    ]);
    const csv = [headers, ...rows].map((row) => row.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'follow-up-results.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fur-container">
      {/* Page Header */}
      <div className='dashboard-header-box'>
        <h1 className="fur-title">Follow-up Results</h1>
        <p className="fur-breadcrumb">Admizan Panel / Super Admin / Follow-up Results</p>
      </div>

      {/* 4 Metric Cards */}
      <div className="fur-metrics-grid">
        <div className="fur-metric-card">
          <div>
            <p className="fur-metric-label">Total Follow-ups</p>
            <div className="fur-metric-val-row">
              <h3 className="fur-metric-val metric-blue">{totalFollowUps}</h3>
            </div>
          </div>
          <div className="fur-metric-icon icon-blue">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
              <circle cx="9" cy="7" r="4" />
              <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
              <path d="M16 3.13a4 4 0 0 1 0 7.75" />
            </svg>
          </div>
        </div>

        <div className="fur-metric-card">
          <div>
            <p className="fur-metric-label">Converted</p>
            <div className="fur-metric-val-row">
              <h3 className="fur-metric-val metric-green">{convertedCount}</h3>
              <span className="fur-metric-pct">({calcPercent(convertedCount)})</span>
            </div>
          </div>
          <div className="fur-metric-icon icon-green">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
              <polyline points="22 4 12 14.01 9 11.01" />
            </svg>
          </div>
        </div>

        <div className="fur-metric-card">
          <div>
            <p className="fur-metric-label">In Follow-up</p>
            <div className="fur-metric-val-row">
              <h3 className="fur-metric-val metric-amber">{inFollowUpCount}</h3>
              <span className="fur-metric-pct">({calcPercent(inFollowUpCount)})</span>
            </div>
          </div>
          <div className="fur-metric-icon icon-amber">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10" />
              <polyline points="12 6 12 12 16 14" />
            </svg>
          </div>
        </div>

        <div className="fur-metric-card">
          <div>
            <p className="fur-metric-label">Not Interested</p>
            <div className="fur-metric-val-row">
              <h3 className="fur-metric-val metric-red">{notInterestedCount}</h3>
              <span className="fur-metric-pct">({calcPercent(notInterestedCount)})</span>
            </div>
          </div>
          <div className="fur-metric-icon icon-red">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10" />
              <line x1="15" y1="9" x2="9" y2="15" />
              <line x1="9" y1="9" x2="15" y2="15" />
            </svg>
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="fur-filter-bar">
        <div className="fur-filter-left">
          {/* Search Input */}
          <div className="fur-search-box">
            <svg className="fur-search-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="11" cy="11" r="8" />
              <path d="m21 21-4.3-4.3" />
            </svg>
            <input
              type="text"
              value={draftSearch}
              onChange={(e) => setDraftSearch(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleApply();
              }}
              placeholder="Search by name, mobile number or lead ID..."
              className="fur-search-input"
            />
          </div>

          {/* Telecaller Dropdown */}
          <div className="fur-filter-group">
            <span className="fur-filter-label">Telecaller</span>
            <select
              value={draftTelecaller}
              onChange={(e) => setDraftTelecaller(e.target.value)}
              className="fur-select"
            >
              {telecallerOptions.map((tc) => (
                <option key={tc} value={tc}>
                  {tc}
                </option>
              ))}
            </select>
          </div>

          {/* Follow-up Status Dropdown */}
          <div className="fur-filter-group">
            <span className="fur-filter-label">Follow-up Status</span>
            <select
              value={draftStatus}
              onChange={(e) => setDraftStatus(e.target.value)}
              className="fur-select"
            >
              <option value="All">All</option>
              {Object.entries(STATUS_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </div>

          {/* Date Popover */}
          <div className="fur-date-wrapper" ref={datePopoverRef}>
            <button
              type="button"
              onClick={() => setShowDatePopover((prev) => !prev)}
              className={`fur-date-btn ${draftDate ? 'active' : ''}`}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#0066ff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <rect width="18" height="18" x="3" y="4" rx="2" ry="2" />
                <line x1="16" x2="16" y1="2" y2="6" />
                <line x1="8" x2="8" y1="2" y2="6" />
                <line x1="3" x2="21" y1="10" y2="10" />
              </svg>
              <span>{draftDate ? formatDisplayDate(draftDate) : 'Select Date'}</span>
            </button>

            {showDatePopover && (
              <div className="fur-date-popover">
                <div className="fur-date-row">
                  <label className="fur-date-lbl">Follow-up Date</label>
                  <input
                    type="date"
                    value={draftDate}
                    onChange={(e) => setDraftDate(e.target.value)}
                    className="fur-date-input"
                  />
                </div>
                <div className="fur-date-footer">
                  <button
                    type="button"
                    onClick={() => setDraftDate('')}
                    className="fur-reset-btn fur-popover-btn"
                  >
                    Clear
                  </button>
                  <button
                    type="button"
                    onClick={handleApply}
                    className="fur-apply-btn fur-popover-btn"
                  >
                    Apply
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Apply & Reset */}
        <div className="fur-filter-actions">
          <button type="button" onClick={handleApply} className="fur-apply-btn">
            Apply
          </button>
          <button type="button" onClick={handleReset} className="fur-reset-btn">
            Reset
          </button>
        </div>
      </div>

      {/* Table Card */}
      <div className="fur-table-card">
        <div className="fur-table-header">
          <div className="fur-table-title-wrap">
            <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="#0066ff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <rect width="18" height="18" x="3" y="4" rx="2" ry="2" />
              <line x1="16" x2="16" y1="2" y2="6" />
              <line x1="8" x2="8" y1="2" y2="6" />
              <line x1="3" x2="21" y1="10" y2="10" />
            </svg>
            <h2 className="fur-table-title">Follow-up Results</h2>
          </div>

          <button type="button" onClick={handleExportCsv} className="fur-export-btn">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#0066ff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="7 10 12 15 17 10" />
              <line x1="12" x2="12" y1="15" y2="3" />
            </svg>
            <span>Export</span>
          </button>
        </div>

        <div className="fur-table-scroll">
          <table className="fur-table">
            <thead>
              <tr>
                <th>S.No</th>
                <th>Lead ID</th>
                <th>Student Name</th>
                <th>Mobile Number</th>
                <th>Assigned To</th>
                <th>Last Follow-up</th>
                <th>Next Follow-up</th>
                <th>Status</th>
                <th>Remarks</th>
                <th className="fur-th-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="10" className="fur-loading-cell">
                    Loading follow-up results...
                  </td>
                </tr>
              ) : filteredResults.length > 0 ? (
                filteredResults.map((item, idx) => (
                  <tr key={item._id || idx}>
                    <td>{idx + 1}</td>
                    <td className="fur-td-bold">{item.leadId}</td>
                    <td className="fur-td-semi">{item.student}</td>
                    <td className="fur-td-mono">{item.mobile}</td>
                    <td>{item.telecaller}</td>
                    <td>{formatDisplayDate(item.lastFollowUp)}</td>
                    <td>{formatDisplayDate(item.nextFollowUp)}</td>
                    <td>
                      <span className={`fur-status-badge ${getStatusBadgeClass(item.status)}`}>
                        {formatStatusLabel(item.status)}
                      </span>
                    </td>
                    <td>{item.remarks}</td>
                    <td className="fur-td-right">
                      <button
                        type="button"
                        onClick={() => setSelectedRecord(item)}
                        className="fur-view-btn"
                      >
                        View
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="10">
                    <div className="fur-empty-box">
                      <div className="fur-empty-circle">
                        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                          <circle cx="12" cy="12" r="10" />
                          <line x1="12" y1="8" x2="12" y2="12" />
                          <line x1="12" y1="16" x2="12.01" y2="16" />
                        </svg>
                      </div>
                      <p className="fur-empty-title">No follow-up results recorded yet</p>
                      <p className="fur-empty-desc">
                        Follow-up progression and student feedback logs will appear here once connected
                        to the backend API.
                      </p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Follow-up Detail Modal */}
      {selectedRecord && (
        <div className="fur-modal-backdrop" onClick={() => setSelectedRecord(null)}>
          <div className="fur-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="fur-modal-header">
              <h3 className="fur-modal-title">Follow-up Details — {selectedRecord.leadId}</h3>
              <button
                type="button"
                className="fur-modal-close-x"
                onClick={() => setSelectedRecord(null)}
              >
                ✕
              </button>
            </div>
            <div className="fur-modal-row">
              <span>Student Name</span>
              <strong>{selectedRecord.student}</strong>
            </div>
            <div className="fur-modal-row">
              <span>Mobile Number</span>
              <strong>{selectedRecord.mobile}</strong>
            </div>
            <div className="fur-modal-row">
              <span>Assigned To</span>
              <strong>{selectedRecord.telecaller}</strong>
            </div>
            <div className="fur-modal-row">
              <span>Last Follow-up</span>
              <strong>{formatDisplayDate(selectedRecord.lastFollowUp)}</strong>
            </div>
            <div className="fur-modal-row">
              <span>Next Follow-up</span>
              <strong>{formatDisplayDate(selectedRecord.nextFollowUp)}</strong>
            </div>
            <div className="fur-modal-row">
              <span>Status</span>
              <span className={`fur-status-badge ${getStatusBadgeClass(selectedRecord.status)}`}>
                {formatStatusLabel(selectedRecord.status)}
              </span>
            </div>
            <div className="fur-modal-row">
              <span>Remarks</span>
              <strong>{selectedRecord.remarks}</strong>
            </div>
            <button
              type="button"
              className="fur-modal-btn"
              onClick={() => setSelectedRecord(null)}
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}