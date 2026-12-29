import React, { useCallback, useEffect, useState } from 'react';
import './TelecallerFollowups.css';
import { telecallerApi } from '../../services/telecallerApi';
import { leadApi } from '../../services/apiClient';

const STATUS_LABELS = {
  pending: 'Pending',
  completed: 'Completed',
  missed: 'Overdue',
};

const getBadgeClass = (status) => {
  if (status === 'completed') return 'completed';
  if (status === 'missed') return 'overdue';
  return 'pending';
};

export default function TelecallerFollowups() {
  const [followups, setFollowups] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [slotFilter, setSlotFilter] = useState('');
  const [loading, setLoading] = useState(false);
  const [updatingId, setUpdatingId] = useState('');
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Discussion Notes / Reason modal state
  const [noteItem, setNoteItem] = useState(null);
  const [noteReason, setNoteReason] = useState('');
  const [noteText, setNoteText] = useState('');
  const [savingNote, setSavingNote] = useState(false);

  const loadFollowups = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await telecallerApi.getFollowUps({
        status: statusFilter || undefined,
        timeSlot: slotFilter || undefined,
      });
      setFollowups(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err?.message || 'Failed to fetch follow-ups.');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, slotFilter]);

  useEffect(() => {
    loadFollowups();
  }, [loadFollowups]);

  const showSuccess = (msg) => {
    setSuccessMsg(msg);
    setTimeout(() => setSuccessMsg(''), 3000);
  };

  const handleToggleStatus = async (item) => {
    const nextStatus = item.status === 'completed' ? 'pending' : 'completed';
    setUpdatingId(item.followUpId);
    setError('');
    try {
      await leadApi.updateFollowUpStatus(item.leadId, item.followUpId, {
        status: nextStatus,
      });
      setFollowups((prev) =>
        prev.map((row) =>
          row.followUp?._id === item.followUpId
            ? { ...row, followUp: { ...row.followUp, status: nextStatus } }
            : row
        )
      );
      showSuccess(`Follow-up marked as ${STATUS_LABELS[nextStatus]}.`);
    } catch (err) {
      setError(err?.message || 'Failed to update follow-up status.');
    } finally {
      setUpdatingId('');
    }
  };

  // Open Notes & Reason box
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
      // Log remarks to backend call logs
      await leadApi.addCallLog(noteItem.leadId, {
        outcome: noteItem.status === 'completed' ? 'connected' : 'follow_up',
        remarks: combined,
      });

      // Update UI row immediately
      setFollowups((prev) =>
        prev.map((row) =>
          row.followUp?._id === noteItem.followUpId
            ? { ...row, followUp: { ...row.followUp, notes: combined } }
            : row
        )
      );

      setNoteItem(null);
      showSuccess('Discussion notes & reason saved.');
    } catch (err) {
      setError(err?.message || 'Failed to save discussion notes.');
    } finally {
      setSavingNote(false);
    }
  };

  const normalizedFollowups = followups.map((row) => {
    const fu = row.followUp || {};
    const student = row.student || {};
    return {
      leadId: row.leadId,
      followUpId: fu._id,
      displayLeadId: student.studentId || row.leadId,
      studentName: student.fullName || '—',
      mobile: student.studentMobile || '—',
      scheduledTime: fu.followUpDate
        ? new Date(fu.followUpDate).toLocaleString()
        : '—',
      timeSlot: fu.timeSlot || '',
      rawNotes: fu.notes || '',
      notes: fu.notes || '—',
      status: fu.status || 'pending',
    };
  });

  const filteredFollowups = normalizedFollowups.filter((item) => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return true;
    return (
      item.studentName.toLowerCase().includes(q) ||
      String(item.displayLeadId).toLowerCase().includes(q) ||
      String(item.mobile).includes(q)
    );
  });

  const totalCount = normalizedFollowups.length;
  const completedCount = normalizedFollowups.filter((f) => f.status === 'completed').length;
  const pendingCount = normalizedFollowups.filter((f) => f.status === 'pending').length;
  const overdueCount = normalizedFollowups.filter((f) => f.status === 'missed').length;

  return (
    <div className="tcf-container">
      <div className="tcf-header">
        <h1 className="tcf-title">My Follow-ups</h1>
        <p className="tcf-breadcrumb">Admizan Panel / Telecaller / My Follow-ups</p>
      </div>

      {error && <p className="tcf-alert tcf-alert-error">{error}</p>}
      {successMsg && <p className="tcf-alert tcf-alert-success">{successMsg}</p>}

      {/* 4 Metric Summary Cards */}
      <div className="tcf-metrics-grid">
        <div className="tcf-metric-card">
          <div>
            <p className="tcf-metric-label">Total Follow-ups</p>
            <h3 className="tcf-metric-val blue">{totalCount}</h3>
          </div>
          <div className="tcf-metric-icon blue">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10" />
              <polyline points="12 6 12 12 16 14" />
            </svg>
          </div>
        </div>

        <div className="tcf-metric-card">
          <div>
            <p className="tcf-metric-label">Completed</p>
            <h3 className="tcf-metric-val green">{completedCount}</h3>
          </div>
          <div className="tcf-metric-icon green">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
              <polyline points="22 4 12 14.01 9 11.01" />
            </svg>
          </div>
        </div>

        <div className="tcf-metric-card">
          <div>
            <p className="tcf-metric-label">Pending Calls</p>
            <h3 className="tcf-metric-val amber">{pendingCount}</h3>
          </div>
          <div className="tcf-metric-icon amber">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="8" x2="12" y2="12" />
              <line x1="12" y1="16" x2="12.01" y2="16" />
            </svg>
          </div>
        </div>

        <div className="tcf-metric-card">
          <div>
            <p className="tcf-metric-label">Overdue</p>
            <h3 className="tcf-metric-val red">{overdueCount}</h3>
          </div>
          <div className="tcf-metric-icon red">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
              <line x1="12" y1="9" x2="12" y2="13" />
              <line x1="12" y1="17" x2="12.01" y2="17" />
            </svg>
          </div>
        </div>
      </div>

      {/* Filter Row */}
      <div className="tcf-filter-row">
        <div className="tcf-search-wrapper">
          <svg className="tcf-search-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="11" cy="11" r="8" />
            <path d="m21 21-4.3-4.3" />
          </svg>
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search student name, Lead ID or mobile..."
            className="tcf-search-input"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="tcf-select"
        >
          <option value="">All Follow-up Status</option>
          <option value="pending">Pending</option>
          <option value="completed">Completed</option>
          <option value="missed">Overdue</option>
        </select>

        <select
          value={slotFilter}
          onChange={(e) => setSlotFilter(e.target.value)}
          className="tcf-select"
        >
          <option value="">All Time Slots</option>
          <option value="morning">Morning (09:00 AM - 12:00 PM)</option>
          <option value="afternoon">Afternoon (12:00 PM - 03:30 PM)</option>
          <option value="evening">Evening (03:30 PM - 07:00 PM)</option>
        </select>

        <button
          type="button"
          onClick={() => {
            setSearchTerm('');
            setStatusFilter('');
            setSlotFilter('');
          }}
          className="tcf-btn-reset"
        >
          Reset
        </button>
      </div>

      {/* Follow-ups Queue Table */}
      <div className="tcf-table-card">
        <div className="tcf-table-scroll">
          <table className="tcf-table">
            <thead>
              <tr className="tcf-thead-row">
                <th className="tcf-th id-col">Lead ID</th>
                <th className="tcf-th">Student Name</th>
                <th className="tcf-th">Mobile</th>
                <th className="tcf-th">Scheduled Time</th>
                <th className="tcf-th">Discussion Notes / Reason</th>
                <th className="tcf-th">Status</th>
                <th className="tcf-th action-col">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="7" className="tcf-td" style={{ textAlign: 'center' }}>
                    Loading follow-ups...
                  </td>
                </tr>
              ) : filteredFollowups.length === 0 ? (
                <tr>
                  <td colSpan="7" className="tcf-td" style={{ textAlign: 'center' }}>
                    No follow-ups found.
                  </td>
                </tr>
              ) : (
                filteredFollowups.map((item) => (
                  <tr key={item.followUpId} className="tcf-tr">
                    <td className="tcf-td id-col">{item.displayLeadId}</td>
                    <td className="tcf-td name-col">{item.studentName}</td>
                    <td className="tcf-td mobile-col">{item.mobile}</td>
                    <td className="tcf-td time-col">{item.scheduledTime}</td>
                    <td className="tcf-td notes-col">
                      <button
                        type="button"
                        onClick={() => openNoteModal(item)}
                        className="tcf-notes-cell-btn"
                        title="Click to write notes and reason"
                      >
                        <span className="tcf-notes-text">
                          {item.rawNotes || 'Add notes / reason...'}
                        </span>
                        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M12 20h9" />
                          <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
                        </svg>
                      </button>
                    </td>
                    <td className="tcf-td">
                      <span className={`tcf-badge ${getBadgeClass(item.status)}`}>
                        {STATUS_LABELS[item.status] || item.status}
                      </span>
                    </td>
                    <td className="tcf-td action-col">
                      <button
                        type="button"
                        onClick={() => {
                          if (item.mobile && item.mobile !== '—') {
                            window.location.href = `tel:${item.mobile}`;
                          }
                        }}
                        className="tcf-dial-btn"
                      >
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
                        </svg>
                        <span>Dial</span>
                      </button>
                      <button
                        type="button"
                        disabled={updatingId === item.followUpId}
                        onClick={() => handleToggleStatus(item)}
                        className="tcf-status-btn"
                      >
                        {item.status === 'completed' ? 'Mark Pending' : 'Mark Done'}
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Discussion Notes & Reason Modal */}
      {noteItem && (
        <div
          className="tcf-modal-backdrop"
          onClick={() => !savingNote && setNoteItem(null)}
        >
          <div className="tcf-modal" onClick={(e) => e.stopPropagation()}>
            <div className="tcf-modal-header">
              <h2 className="tcf-modal-title">
                Discussion Notes — {noteItem.studentName}
              </h2>
              <button
                type="button"
                className="tcf-modal-close"
                onClick={() => setNoteItem(null)}
                disabled={savingNote}
              >
                ×
              </button>
            </div>

            <form onSubmit={handleSaveNote} className="tcf-modal-form">
              <label className="tcf-field-label">
                Reason
                <input
                  type="text"
                  value={noteReason}
                  onChange={(e) => setNoteReason(e.target.value)}
                  placeholder="e.g. Fee concession inquiry, parent callback..."
                  className="tcf-field-input"
                  maxLength={200}
                />
              </label>

              <label className="tcf-field-label">
                Discussion Notes
                <textarea
                  rows="4"
                  value={noteText}
                  onChange={(e) => setNoteText(e.target.value)}
                  placeholder="Write detailed discussion notes here..."
                  className="tcf-field-textarea"
                  maxLength={800}
                  autoFocus
                />
              </label>

              <div className="tcf-modal-actions">
                <button
                  type="button"
                  className="tcf-btn-cancel"
                  onClick={() => setNoteItem(null)}
                  disabled={savingNote}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="tcf-btn-submit"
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