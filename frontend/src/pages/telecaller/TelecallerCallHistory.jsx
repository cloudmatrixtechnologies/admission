import React, { useCallback, useEffect, useState } from 'react';
import './TelecallerCallHistory.css';
import { leadApi } from '../../services/apiClient';

const OUTCOME_LABELS = {
  connected: 'Connected',
  follow_up: 'Follow-up',
  not_interested: 'Not Interested',
  busy: 'Busy',
  no_answer: 'No Answer',
};

const getOutcomeClass = (outcome) => {
  if (outcome === 'connected') return 'connected';
  if (outcome === 'follow_up') return 'follow-up';
  if (outcome === 'not_interested') return 'rejected';
  return 'busy';
};

export default function TelecallerCallHistory() {
  const [history, setHistory] = useState([]);
  const [counts, setCounts] = useState({
    totalCalls: 0,
    connectedCalls: 0,
    followUpCalls: 0,
    notInterestedCalls: 0,
    busyCalls: 0,
    noAnswerCalls: 0,
  });
  const [searchTerm, setSearchTerm] = useState('');
  const [outcomeFilter, setOutcomeFilter] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Call Notes / Discussion modal state
  const [noteItem, setNoteItem] = useState(null);
  const [noteReason, setNoteReason] = useState('');
  const [noteText, setNoteText] = useState('');
  const [savingNote, setSavingNote] = useState(false);

  const loadHistory = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const payload = await leadApi.getCallHistory({
        outcome: outcomeFilter || undefined,
        timeline: dateFilter || undefined,
      });

      if (payload?.counts) {
        setCounts(payload.counts);
      }

      const list = Array.isArray(payload?.logs)
        ? payload.logs
        : Array.isArray(payload?.data)
          ? payload.data
          : [];
      setHistory(list);
    } catch (err) {
      setError(err?.message || 'Failed to fetch call history.');
    } finally {
      setLoading(false);
    }
  }, [outcomeFilter, dateFilter]);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  const showSuccess = (msg) => {
    setSuccessMsg(msg);
    setTimeout(() => setSuccessMsg(''), 3000);
  };

  // Open Notes & Reason modal
  const openNoteModal = (item) => {
    setNoteItem(item);
    const existing = item.rawNotes || '';
    if (existing.includes(' | ')) {
      const [reasonPart, ...rest] = existing.split(' | ');
      setNoteReason(reasonPart.trim());
      setNoteText(rest.join(' | ').trim());
    } else {
      setNoteReason('');
      setNoteText(existing);
    }
    setError('');
  };

  // Save Notes & Reason
  const handleSaveNote = async (e) => {
    e.preventDefault();
    if (!noteItem) return;

    const combined = [noteReason.trim(), noteText.trim()]
      .filter(Boolean)
      .join(' | ');

    if (!combined) {
      setError('Please enter a reason or note.');
      return;
    }

    setSavingNote(true);
    setError('');
    try {
      await leadApi.addCallLog(noteItem.rawLeadId, {
        outcome: noteItem.outcome || 'connected',
        remarks: combined,
      });

      setHistory((prev) =>
        prev.map((row) =>
          row._id === noteItem.id ? { ...row, remarks: combined } : row
        )
      );

      setNoteItem(null);
      showSuccess('Call notes & reason saved.');
      await loadHistory();
    } catch (err) {
      setError(err?.message || 'Failed to save call notes.');
    } finally {
      setSavingNote(false);
    }
  };

  const normalizedHistory = history.map((item) => {
    const student = item.student || {};
    return {
      id: item._id,
      rawLeadId: item.leadId,
      leadId: student.studentId || item.leadId,
      studentName: student.fullName || '—',
      mobile:
        student.studentMobile ||
        student.mobile ||
        student.parent?.mobileNumber ||
        student.parentUser?.mobileNumber ||
        '—',
      outcome: item.outcome || '',
      rawNotes: item.remarks || '',
      notes: item.remarks || '—',
      timestamp: item.calledAt
        ? new Date(item.calledAt).toLocaleString()
        : '—',
    };
  });

  const filteredHistory = normalizedHistory.filter((item) => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return true;
    return (
      item.studentName.toLowerCase().includes(q) ||
      String(item.leadId).toLowerCase().includes(q) ||
      String(item.mobile).includes(q)
    );
  });

  return (
    <div className="tch-container">
      <div className="tch-header">
        <h1 className="tch-title">Call History &amp; Logs</h1>
        <p className="tch-breadcrumb">Admizan Panel / Telecaller / Call History</p>
      </div>

      {error && <p className="tch-alert tch-alert-error">{error}</p>}
      {successMsg && <p className="tch-alert tch-alert-success">{successMsg}</p>}

      {/* 4 Summary Stat Cards */}
      <div className="tch-metrics-grid">
        <div className="tch-metric-card">
          <div>
            <p className="tch-metric-label">Total Calls Logged</p>
            <h3 className="tch-metric-val blue">{counts.totalCalls}</h3>
          </div>
          <div className="tch-metric-icon blue">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
            </svg>
          </div>
        </div>

        <div className="tch-metric-card">
          <div>
            <p className="tch-metric-label">Connected</p>
            <h3 className="tch-metric-val green">{counts.connectedCalls}</h3>
          </div>
          <div className="tch-metric-icon green">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
              <polyline points="22 4 12 14.01 9 11.01" />
            </svg>
          </div>
        </div>

        <div className="tch-metric-card">
          <div>
            <p className="tch-metric-label">Follow-ups Created</p>
            <h3 className="tch-metric-val amber">{counts.followUpCalls}</h3>
          </div>
          <div className="tch-metric-icon amber">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10" />
              <polyline points="12 6 12 12 16 14" />
            </svg>
          </div>
        </div>

        <div className="tch-metric-card">
          <div>
            <p className="tch-metric-label">Not Interested</p>
            <h3 className="tch-metric-val red">{counts.notInterestedCalls}</h3>
          </div>
          <div className="tch-metric-icon red">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10" />
              <line x1="15" y1="9" x2="9" y2="15" />
              <line x1="9" y1="9" x2="15" y2="15" />
            </svg>
          </div>
        </div>
      </div>

      {/* Filter Row */}
      <div className="tch-filter-row">
        <div className="tch-search-wrapper">
          <svg className="tch-search-icon" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="11" cy="11" r="8" />
            <path d="m21 21-4.3-4.3" />
          </svg>
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search student name, Lead ID or mobile..."
            className="tch-search-input"
          />
        </div>

        <select
          value={outcomeFilter}
          onChange={(e) => setOutcomeFilter(e.target.value)}
          className="tch-select"
        >
          <option value="">All Call Outcomes</option>
          <option value="connected">Connected</option>
          <option value="follow_up">Follow-up</option>
          <option value="not_interested">Not Interested</option>
          <option value="busy">Busy</option>
          <option value="no_answer">No Answer</option>
        </select>

        <select
          value={dateFilter}
          onChange={(e) => setDateFilter(e.target.value)}
          className="tch-select"
        >
          <option value="">All Timelines</option>
          <option value="today">Today Only</option>
          <option value="yesterday">Yesterday</option>
          <option value="older">Older Records</option>
        </select>

        <button
          type="button"
          onClick={() => {
            setSearchTerm('');
            setOutcomeFilter('');
            setDateFilter('');
          }}
          className="tch-btn-reset"
        >
          Reset
        </button>
      </div>

      {/* Table Card (Horizontal Scroll Enabled) */}
      <div className="tch-table-card">
        <div className="tch-table-scroll">
          <table className="tch-table">
            <thead>
              <tr className="tch-thead-row">
                <th className="tch-th id-col">Call ID</th>
                <th className="tch-th">Lead ID</th>
                <th className="tch-th">Student Name</th>
                <th className="tch-th">Mobile</th>
                <th className="tch-th">Call Outcome</th>
                <th className="tch-th">Call Notes / Discussion</th>
                <th className="tch-th">Call Timestamp</th>
                <th className="tch-th action-col">Action</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="8" className="tch-td" style={{ textAlign: 'center' }}>
                    Loading call history...
                  </td>
                </tr>
              ) : filteredHistory.length === 0 ? (
                <tr>
                  <td colSpan="8" className="tch-td" style={{ textAlign: 'center' }}>
                    No call logs found.
                  </td>
                </tr>
              ) : (
                filteredHistory.map((item) => (
                  <tr key={item.id} className="tch-tr">
                    <td className="tch-td id-col">{item.id}</td>
                    <td className="tch-td lead-col">{item.leadId}</td>
                    <td className="tch-td name-col">{item.studentName}</td>
                    <td className="tch-td mobile-col">{item.mobile}</td>
                    <td className="tch-td">
                      <span className={`tch-badge ${getOutcomeClass(item.outcome)}`}>
                        {OUTCOME_LABELS[item.outcome] || item.outcome}
                      </span>
                    </td>
                    <td className="tch-td notes-col">
                      <button
                        type="button"
                        onClick={() => openNoteModal(item)}
                        className="tch-notes-cell-btn"
                        title="Click to write notes and reason"
                      >
                        <span className="tch-notes-text">
                          {item.rawNotes || 'Add notes / reason...'}
                        </span>
                        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M12 20h9" />
                          <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
                        </svg>
                      </button>
                    </td>
                    <td className="tch-td time-col">{item.timestamp}</td>
                    <td className="tch-td action-col">
                      <button
                        type="button"
                        onClick={() => {
                          if (item.mobile && item.mobile !== '—') {
                            window.location.href = `tel:${item.mobile}`;
                          }
                        }}
                        className="tch-redial-btn"
                      >
                        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
                        </svg>
                        <span>Re-dial</span>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Call Notes & Reason Modal */}
      {noteItem && (
        <div
          className="tch-modal-backdrop"
          onClick={() => !savingNote && setNoteItem(null)}
        >
          <div className="tch-modal" onClick={(e) => e.stopPropagation()}>
            <div className="tch-modal-header">
              <h2 className="tch-modal-title">
                Call Notes — {noteItem.studentName}
              </h2>
              <button
                type="button"
                className="tch-modal-close"
                onClick={() => setNoteItem(null)}
                disabled={savingNote}
              >
                ×
              </button>
            </div>

            <form onSubmit={handleSaveNote} className="tch-modal-form">
              <label className="tch-field-label">
                Reason
                <input
                  type="text"
                  value={noteReason}
                  onChange={(e) => setNoteReason(e.target.value)}
                  placeholder="e.g. Fee concession inquiry, parent callback..."
                  className="tch-field-input"
                  maxLength={200}
                />
              </label>

              <label className="tch-field-label">
                Discussion Notes
                <textarea
                  rows="4"
                  value={noteText}
                  onChange={(e) => setNoteText(e.target.value)}
                  placeholder="Write detailed call discussion notes here..."
                  className="tch-field-textarea"
                  maxLength={800}
                  autoFocus
                />
              </label>

              <div className="tch-modal-actions">
                <button
                  type="button"
                  className="tch-btn-cancel"
                  onClick={() => setNoteItem(null)}
                  disabled={savingNote}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="tch-btn-submit"
                  disabled={savingNote}
                >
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