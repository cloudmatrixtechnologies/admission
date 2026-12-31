import React, { useCallback, useEffect, useRef, useState } from 'react';
import './TelecallerAssignedLeads.css';
import { telecallerApi } from '../../services/telecallerApi';
import { leadApi } from '../../services/apiClient';

const CALL_STATUS_LABELS = {
  not_called: 'Pending',
  called: 'Called',
  connected: 'Connected',
  not_connected: 'Not Connected',
  interested: 'Interested',
  not_interested: 'Not Interested',
  follow_up_required: 'Follow-up',
  follow_up: 'Follow-up',
  busy: 'Busy',
  no_answer: 'No Answer',
};

const getStatusLabel = (callStatus) =>
  CALL_STATUS_LABELS[callStatus] || 'Pending';

const getStatusClass = (callStatus) => {
  if (callStatus === 'connected' || callStatus === 'interested') {
    return 'connected';
  }
  if (callStatus === 'follow_up_required' || callStatus === 'follow_up') {
    return 'follow-up';
  }
  return 'pending';
};

const formatDate = (value) => {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

const formatDateOnly = (value) => {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

const extractLeadsList = (res) => {
  if (!res) return [];
  if (Array.isArray(res)) return res;
  if (Array.isArray(res?.data?.leads)) return res.data.leads;
  if (Array.isArray(res?.leads)) return res.leads;
  if (Array.isArray(res?.data)) return res.data;
  return [];
};

const getCourseDisplay = (lead) => {
  const courses = Array.isArray(lead.interestedCourses)
    ? lead.interestedCourses
    : [];
  if (courses.length === 0) return '—';

  const names = courses
    .map((c) => {
      if (typeof c === 'object' && c !== null) {
        return c.courseName || c.name || c.title || c.code || null;
      }
      return typeof c === 'string' && c.trim() ? c.trim() : null;
    })
    .filter(Boolean);

  return names.length > 0 ? names.join(', ') : '—';
};

const getCollegeDisplay = (lead) => {
  const colleges = Array.isArray(lead.interestedColleges)
    ? lead.interestedColleges
    : [];
  if (colleges.length === 0) return '—';

  const names = colleges
    .map((c) => {
      if (typeof c === 'object' && c !== null) {
        return c.collegeName || c.name || null;
      }
      return typeof c === 'string' && c.trim() ? c.trim() : null;
    })
    .filter(Boolean);

  return names.length > 0 ? names.join(', ') : '—';
};

export default function TelecallerAssignedLeads() {
  const [leads, setLeads] = useState([]);
  const [colleges, setColleges] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [collegeFilter, setCollegeFilter] = useState('');
  const [loading, setLoading] = useState(false);
  const [updatingId, setUpdatingId] = useState('');
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // View Student Full Details Modal state
  const [viewLead, setViewLead] = useState(null);

  // Log Call Modal state
  const [callLogLead, setCallLogLead] = useState(null);
  const [callOutcome, setCallOutcome] = useState('connected');
  const [callRemarks, setCallRemarks] = useState('');
  const [savingCallLog, setSavingCallLog] = useState(false);

  // Follow-up Modal state
  const [followUpLead, setFollowUpLead] = useState(null);
  const [followUpDate, setFollowUpDate] = useState('');
  const [followUpSlot, setFollowUpSlot] = useState('morning');
  const [followUpNotes, setFollowUpNotes] = useState('');
  const [savingFollowUp, setSavingFollowUp] = useState(false);

  const successTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (successTimerRef.current) {
        clearTimeout(successTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    telecallerApi
      .getColleges()
      .then((res) => {
        const list = Array.isArray(res)
          ? res
          : Array.isArray(res?.data?.colleges)
            ? res.data.colleges
            : Array.isArray(res?.data)
              ? res.data
              : Array.isArray(res?.colleges)
                ? res.colleges
                : [];
        setColleges(list);
      })
      .catch(() => {
        // Non-blocking: college dropdown will stay empty
      });
  }, []);

  const loadLeads = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await telecallerApi.getAssignedLeads({
        callStatus: statusFilter || undefined,
        collegeId: collegeFilter || undefined,
      });
      setLeads(extractLeadsList(res));
    } catch (err) {
      setError(err?.message || 'Failed to fetch assigned leads.');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, collegeFilter]);

  useEffect(() => {
    loadLeads();
  }, [loadLeads]);

  const showSuccess = (msg) => {
    setSuccessMsg(msg);
    if (successTimerRef.current) {
      clearTimeout(successTimerRef.current);
    }
    successTimerRef.current = setTimeout(() => setSuccessMsg(''), 3000);
  };

  const handleStatusChange = async (leadId, newCallStatus) => {
    setUpdatingId(leadId);
    setError('');
    try {
      await leadApi.updateCallStatus(leadId, { callStatus: newCallStatus });
      setLeads((prev) =>
        prev.map((lead) =>
          lead._id === leadId ? { ...lead, callStatus: newCallStatus } : lead
        )
      );
      setViewLead((prev) =>
        prev && prev._id === leadId ? { ...prev, callStatus: newCallStatus } : prev
      );
      showSuccess('Call status updated.');
    } catch (err) {
      setError(err?.message || 'Failed to update call status.');
    } finally {
      setUpdatingId('');
    }
  };

  // Open / Submit Log Call
  const openCallLogModal = (lead) => {
    setCallLogLead(lead);
    setCallOutcome('connected');
    setCallRemarks('');
    setError('');
  };

  const handleSaveCallLog = async (e) => {
    e.preventDefault();
    if (!callLogLead) return;
    setSavingCallLog(true);
    setError('');
    try {
      await leadApi.addCallLog(callLogLead._id, {
        outcome: callOutcome,
        remarks: callRemarks.trim(),
      });
      const savedLeadId = callLogLead._id;
      setCallLogLead(null);
      showSuccess('Call log saved.');
      await loadLeads();
      if (viewLead && viewLead._id === savedLeadId) {
        setViewLead(null);
      }
    } catch (err) {
      setError(err?.message || 'Failed to save call log.');
    } finally {
      setSavingCallLog(false);
    }
  };

  // Open / Submit Follow-up
  const openFollowUpModal = (lead) => {
    setFollowUpLead(lead);
    setFollowUpDate('');
    setFollowUpSlot('morning');
    setFollowUpNotes('');
    setError('');
  };

  const handleSaveFollowUp = async (e) => {
    e.preventDefault();
    if (!followUpLead || !followUpDate) return;
    setSavingFollowUp(true);
    setError('');
    try {
      await leadApi.addFollowUp(followUpLead._id, {
        followUpDate: new Date(followUpDate).toISOString(),
        timeSlot: followUpSlot || null,
        notes: followUpNotes.trim(),
      });
      const savedLeadId = followUpLead._id;
      setFollowUpLead(null);
      showSuccess('Follow-up scheduled.');
      await loadLeads();
      if (viewLead && viewLead._id === savedLeadId) {
        setViewLead(null);
      }
    } catch (err) {
      setError(err?.message || 'Failed to schedule follow-up.');
    } finally {
      setSavingFollowUp(false);
    }
  };

  const normalizedLeads = leads.map((lead) => {
    const student =
      typeof lead.student === 'object' && lead.student !== null
        ? lead.student
        : {};
    const academic =
      typeof student.academic === 'object' && student.academic !== null
        ? student.academic
        : {};

    const mobile =
      student.studentMobile ||
      student.mobile ||
      student.phone ||
      lead.studentMobile ||
      '—';

    const tenth =
      academic.tenthPercentage ??
      academic.tenth ??
      student.tenthPercentage ??
      null;

    const twelfth =
      academic.twelfthPercentage ??
      academic.twelfth ??
      student.twelfthPercentage ??
      null;

    return {
      raw: lead,
      _id: lead._id,
      displayId: student.studentId || lead._id,
      name: student.fullName || '—',
      college: getCollegeDisplay(lead),
      course: getCourseDisplay(lead),
      mobile,
      tenth,
      twelfth,
      callStatus: lead.callStatus || 'not_called',
    };
  });

  const filteredLeads = normalizedLeads.filter((lead) => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return true;
    return (
      lead.name.toLowerCase().includes(q) ||
      String(lead.displayId).toLowerCase().includes(q) ||
      String(lead.mobile).toLowerCase().includes(q) ||
      lead.college.toLowerCase().includes(q)
    );
  });

  const totalCount = normalizedLeads.length;
  const pendingCount = normalizedLeads.filter(
    (l) =>
      l.callStatus === 'not_called' ||
      l.callStatus === 'not_connected' ||
      l.callStatus === 'busy' ||
      l.callStatus === 'no_answer'
  ).length;
  const followUpCount = normalizedLeads.filter(
    (l) => l.callStatus === 'follow_up_required' || l.callStatus === 'follow_up'
  ).length;
  const connectedCount = normalizedLeads.filter(
    (l) =>
      l.callStatus === 'connected' ||
      l.callStatus === 'interested' ||
      l.callStatus === 'called'
  ).length;

  const viewedStudent =
    viewLead && typeof viewLead.student === 'object' && viewLead.student !== null
      ? viewLead.student
      : {};
  const viewedAcademic =
    typeof viewedStudent.academic === 'object' && viewedStudent.academic !== null
      ? viewedStudent.academic
      : {};
  const viewedMobile =
    viewedStudent.studentMobile ||
    viewedStudent.mobile ||
    viewedStudent.phone ||
    viewLead?.studentMobile ||
    '—';
  const viewedCourses = Array.isArray(viewLead?.interestedCourses)
    ? viewLead.interestedCourses
    : [];
  const viewedColleges = Array.isArray(viewLead?.interestedColleges)
    ? viewLead.interestedColleges
    : [];

  return (
    <div className="tal-container">
      <div className="tal-header">
        <h1 className="tal-title">My Assigned Leads</h1>
        <p className="tal-breadcrumb">Admizan Panel / Telecaller / Assigned Leads</p>
      </div>

      {error && <p className="tal-alert tal-alert-error">{error}</p>}
      {successMsg && <p className="tal-alert tal-alert-success">{successMsg}</p>}

      {/* 4 Stat Cards */}
      <div className="tal-metrics-grid">
        <div className="tal-metric-card">
          <div>
            <p className="tal-metric-label">Total Assigned</p>
            <h3 className="tal-metric-val blue">{totalCount}</h3>
          </div>
          <div className="tal-metric-icon blue">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" />
            </svg>
          </div>
        </div>

        <div className="tal-metric-card">
          <div>
            <p className="tal-metric-label">Pending Calls</p>
            <h3 className="tal-metric-val amber">{pendingCount}</h3>
          </div>
          <div className="tal-metric-icon amber">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10" /><line x1="12" y1="8" x2="12" y2="12" /><line x1="12" y1="16" x2="12.01" y2="16" />
            </svg>
          </div>
        </div>

        <div className="tal-metric-card">
          <div>
            <p className="tal-metric-label">Follow-ups</p>
            <h3 className="tal-metric-val green">{followUpCount}</h3>
          </div>
          <div className="tal-metric-icon green">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" />
            </svg>
          </div>
        </div>

        <div className="tal-metric-card">
          <div>
            <p className="tal-metric-label">Connected / Done</p>
            <h3 className="tal-metric-val purple">{connectedCount}</h3>
          </div>
          <div className="tal-metric-icon purple">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="23 6 13.5 15.5 8.5 10.5 1 18" /><polyline points="17 6 23 6 23 12" />
            </svg>
          </div>
        </div>
      </div>

      {/* Filter Row */}
      <div className="tal-filter-row">
        <div className="tal-search-wrapper">
          <svg className="tal-search-icon" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="11" cy="11" r="8" /><path d="m21 21-4.3-4.3" />
          </svg>
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search student name, personal ID or mobile..."
            className="tal-search-input"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="tal-select"
        >
          <option value="">All Call Status</option>
          <option value="not_called">Pending</option>
          <option value="called">Called</option>
          <option value="follow_up_required">Follow-up</option>
          <option value="connected">Connected</option>
          <option value="interested">Interested</option>
          <option value="not_interested">Not Interested</option>
          <option value="not_connected">Not Connected</option>
        </select>

        <select
          value={collegeFilter}
          onChange={(e) => setCollegeFilter(e.target.value)}
          className="tal-select"
        >
          <option value="">All Colleges</option>
          {colleges.map((col, idx) => {
            const colId = col._id || col.id || String(idx);
            return (
              <option key={colId} value={colId}>
                {col.collegeName || col.name || 'College'}
              </option>
            );
          })}
        </select>

        <button
          type="button"
          onClick={() => {
            setSearchTerm('');
            setStatusFilter('');
            setCollegeFilter('');
          }}
          className="tal-btn-reset"
        >
          Reset
        </button>
      </div>

      {/* Horizontal Scrollable Leads Table Card */}
      <div className="tal-table-card">
        <div className="tal-table-scroll">
          <table className="tal-table">
            <thead>
              <tr className="tal-thead-row">
                <th className="tal-th id-col">Personal ID</th>
                <th className="tal-th">Student Name</th>
                <th className="tal-th">College</th>
                <th className="tal-th">Course</th>
                <th className="tal-th">10th / 12th (%)</th>
                <th className="tal-th">Mobile</th>
                <th className="tal-th">Call Status</th>
                <th className="tal-th action-col">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="8" className="tal-td tal-empty-cell">
                    Loading assigned leads...
                  </td>
                </tr>
              ) : filteredLeads.length === 0 ? (
                <tr>
                  <td colSpan="8" className="tal-td tal-empty-cell">
                    No assigned leads found.
                  </td>
                </tr>
              ) : (
                filteredLeads.map((lead) => (
                  <tr key={lead._id} className="tal-tr">
                    <td className="tal-td id-col">{lead.displayId}</td>
                    <td className="tal-td name-col">{lead.name}</td>
                    <td className="tal-td college-col">{lead.college}</td>
                    <td className="tal-td course-col">{lead.course}</td>
                    <td className="tal-td marks-col">
                      {lead.tenth !== null && lead.tenth !== undefined
                        ? `${lead.tenth}%`
                        : '—'}{' '}
                      /{' '}
                      {lead.twelfth !== null && lead.twelfth !== undefined
                        ? `${lead.twelfth}%`
                        : '—'}
                    </td>
                    <td className="tal-td mobile-col">{lead.mobile}</td>
                    <td className="tal-td">
                      <span className={`tal-badge ${getStatusClass(lead.callStatus)}`}>
                        {getStatusLabel(lead.callStatus)}
                      </span>
                    </td>
                    <td className="tal-td action-col">
                      <div className="tal-actions-group">
                        <button
                          type="button"
                          onClick={() => setViewLead(lead.raw)}
                          className="tal-view-btn"
                        >
                          View
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            if (lead.mobile && lead.mobile !== '—') {
                              window.location.href = `tel:${lead.mobile}`;
                            }
                          }}
                          className="tal-dial-btn"
                        >
                          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
                          </svg>
                          <span>Dial</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => openCallLogModal(lead.raw)}
                          className="tal-log-btn"
                        >
                          Log Call
                        </button>

                        <button
                          type="button"
                          onClick={() => openFollowUpModal(lead.raw)}
                          className="tal-followup-btn"
                        >
                          Follow-up
                        </button>

                        <select
                          value={lead.callStatus}
                          disabled={updatingId === lead._id}
                          onChange={(e) => handleStatusChange(lead._id, e.target.value)}
                          className="tal-action-status-select"
                          title="Change status"
                        >
                          <option value="not_called">Pending</option>
                          <option value="called">Called</option>
                          <option value="connected">Connected</option>
                          <option value="follow_up_required">Follow-up</option>
                          <option value="interested">Interested</option>
                          <option value="not_interested">Not Interested</option>
                          <option value="not_connected">Not Connected</option>
                        </select>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* View Student Full Details Modal */}
      {viewLead && (
        <div
          className="tal-modal-backdrop"
          onClick={() => setViewLead(null)}
        >
          <div
            className="tal-modal tal-modal-wide"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="tal-modal-header">
              <div>
                <h2 className="tal-modal-title">
                  {viewedStudent.fullName || 'Student Details'}
                </h2>
                <div className="tal-modal-subtitle">
                  <span>{viewedStudent.studentId || viewLead._id}</span>
                  <span className={`tal-badge ${getStatusClass(viewLead.callStatus)}`}>
                    {getStatusLabel(viewLead.callStatus)}
                  </span>
                </div>
              </div>
              <button
                type="button"
                className="tal-modal-close"
                onClick={() => setViewLead(null)}
              >
                ×
              </button>
            </div>

            <div className="tal-detail-body">
              {/* Student Profile */}
              <section className="tal-detail-section">
                <h3 className="tal-detail-heading">Student Profile</h3>
                <div className="tal-detail-grid">
                  <div className="tal-detail-item">
                    <span className="tal-detail-label">Full Name</span>
                    <span className="tal-detail-value">{viewedStudent.fullName || '—'}</span>
                  </div>
                  <div className="tal-detail-item">
                    <span className="tal-detail-label">Student ID</span>
                    <span className="tal-detail-value">{viewedStudent.studentId || '—'}</span>
                  </div>
                  <div className="tal-detail-item">
                    <span className="tal-detail-label">Email</span>
                    <span className="tal-detail-value">{viewedStudent.email || '—'}</span>
                  </div>
                  <div className="tal-detail-item">
                    <span className="tal-detail-label">Mobile</span>
                    <span className="tal-detail-value">{viewedMobile}</span>
                  </div>
                  <div className="tal-detail-item">
                    <span className="tal-detail-label">Date of Birth</span>
                    <span className="tal-detail-value">{formatDateOnly(viewedStudent.dateOfBirth)}</span>
                  </div>
                  <div className="tal-detail-item">
                    <span className="tal-detail-label">Gender</span>
                    <span className="tal-detail-value">{viewedStudent.gender || '—'}</span>
                  </div>
                  <div className="tal-detail-item">
                    <span className="tal-detail-label">Student DB ID</span>
                    <span className="tal-detail-value tal-mono">{viewedStudent._id || '—'}</span>
                  </div>
                  <div className="tal-detail-item">
                    <span className="tal-detail-label">Parent User ID</span>
                    <span className="tal-detail-value tal-mono">{viewedStudent.parentUser || '—'}</span>
                  </div>
                </div>
              </section>

              {/* Academic & Lead Info */}
              <section className="tal-detail-section">
                <h3 className="tal-detail-heading">Academic &amp; Lead Info</h3>
                <div className="tal-detail-grid">
                  <div className="tal-detail-item">
                    <span className="tal-detail-label">Lead Status</span>
                    <span className="tal-detail-value">{viewLead.status || '—'}</span>
                  </div>
                  <div className="tal-detail-item">
                    <span className="tal-detail-label">Source</span>
                    <span className="tal-detail-value">{viewLead.source || '—'}</span>
                  </div>
                  <div className="tal-detail-item">
                    <span className="tal-detail-label">10th / 12th (%)</span>
                    <span className="tal-detail-value">
                      {viewedAcademic.tenthPercentage ?? viewedAcademic.tenth ?? '—'} /{' '}
                      {viewedAcademic.twelfthPercentage ?? viewedAcademic.twelfth ?? '—'}
                    </span>
                  </div>
                  <div className="tal-detail-item">
                    <span className="tal-detail-label">Stream / Course</span>
                    <span className="tal-detail-value">{viewedAcademic.stream || getCourseDisplay(viewLead)}</span>
                  </div>
                  <div className="tal-detail-item">
                    <span className="tal-detail-label">Assigned At</span>
                    <span className="tal-detail-value">{formatDate(viewLead.assignedAt)}</span>
                  </div>
                  <div className="tal-detail-item">
                    <span className="tal-detail-label">Created At</span>
                    <span className="tal-detail-value">{formatDate(viewLead.createdAt)}</span>
                  </div>
                </div>

                {viewedCourses.length > 0 && (
                  <div className="tal-detail-note">
                    <strong>Interested Courses:</strong>{' '}
                    {viewedCourses
                      .map((c) =>
                        typeof c === 'object' && c !== null
                          ? c.courseName || c.name || c._id
                          : String(c)
                      )
                      .join(', ')}
                  </div>
                )}

                {viewLead.reviewRemarks && (
                  <div className="tal-detail-note">
                    <strong>Review Remarks:</strong> {viewLead.reviewRemarks}
                  </div>
                )}
              </section>

              {/* Interested Colleges */}
              <section className="tal-detail-section">
                <h3 className="tal-detail-heading">
                  Interested Colleges ({viewedColleges.length})
                </h3>
                {viewedColleges.length === 0 ? (
                  <p className="tal-detail-empty">No colleges listed.</p>
                ) : (
                  <div className="tal-college-list">
                    {viewedColleges.map((col, idx) => (
                      <div key={col._id || idx} className="tal-college-card">
                        <strong>{col.collegeName || 'College'}</strong>
                        <span>
                          {[col.category, col.district, col.state]
                            .filter(Boolean)
                            .join(', ') || '—'}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              {/* Call Logs & Follow-ups */}
              <div className="tal-detail-two-col">
                <section className="tal-detail-section">
                  <h3 className="tal-detail-heading">
                    Call Logs ({(viewLead.callLogs || []).length})
                  </h3>
                  {(viewLead.callLogs || []).length === 0 ? (
                    <p className="tal-detail-empty">No call logs yet.</p>
                  ) : (
                    <ul className="tal-detail-list">
                      {viewLead.callLogs.map((log, i) => (
                        <li key={log._id || i}>
                          <strong>{log.outcome}</strong> · {formatDate(log.calledAt || log.createdAt)}
                          {log.remarks ? ` — ${log.remarks}` : ''}
                        </li>
                      ))}
                    </ul>
                  )}
                </section>

                <section className="tal-detail-section">
                  <h3 className="tal-detail-heading">
                    Follow-ups ({(viewLead.followUps || []).length})
                  </h3>
                  {(viewLead.followUps || []).length === 0 ? (
                    <p className="tal-detail-empty">No follow-ups scheduled.</p>
                  ) : (
                    <ul className="tal-detail-list">
                      {viewLead.followUps.map((fu, i) => (
                        <li key={fu._id || i}>
                          <strong>{fu.status || 'pending'}</strong> ({fu.timeSlot || 'any'}) ·{' '}
                          {formatDate(fu.followUpDate)}
                          {fu.notes ? ` — ${fu.notes}` : ''}
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              </div>

              {/* Lead History */}
              <section className="tal-detail-section">
                <h3 className="tal-detail-heading">
                  Activity History ({(viewLead.history || []).length})
                </h3>
                {(viewLead.history || []).length === 0 ? (
                  <p className="tal-detail-empty">No history recorded.</p>
                ) : (
                  <ul className="tal-detail-list">
                    {viewLead.history.map((item, i) => (
                      <li key={item._id || i}>
                        <strong>{item.action}</strong> · {formatDate(item.createdAt)}
                        {item.remarks ? ` — ${item.remarks}` : ''}
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </div>

            <div className="tal-modal-actions">
              {viewedMobile !== '—' && (
                <a
                  href={`tel:${viewedMobile}`}
                  className="tal-dial-btn tal-modal-link-btn"
                >
                  Dial
                </a>
              )}
              <button
                type="button"
                className="tal-log-btn"
                onClick={() => {
                  const target = viewLead;
                  setViewLead(null);
                  openCallLogModal(target);
                }}
              >
                Log Call
              </button>
              <button
                type="button"
                className="tal-btn-cancel"
                onClick={() => setViewLead(null)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Log Call Modal */}
      {callLogLead && (
        <div
          className="tal-modal-backdrop"
          onClick={() => !savingCallLog && setCallLogLead(null)}
        >
          <div className="tal-modal" onClick={(e) => e.stopPropagation()}>
            <div className="tal-modal-header">
              <h2 className="tal-modal-title">
                Log Call — {callLogLead.student?.fullName || 'Student'}
              </h2>
              <button
                type="button"
                className="tal-modal-close"
                onClick={() => setCallLogLead(null)}
                disabled={savingCallLog}
              >
                ×
              </button>
            </div>
            <form onSubmit={handleSaveCallLog} className="tal-modal-form">
              <label className="tal-field-label">
                Call Outcome *
                <select
                  value={callOutcome}
                  onChange={(e) => setCallOutcome(e.target.value)}
                  className="tal-field-input"
                  required
                >
                  <option value="connected">Connected</option>
                  <option value="follow_up">Follow-up</option>
                  <option value="not_interested">Not Interested</option>
                  <option value="busy">Busy</option>
                  <option value="no_answer">No Answer</option>
                </select>
              </label>

              <label className="tal-field-label">
                Remarks / Discussion Notes
                <textarea
                  rows="3"
                  value={callRemarks}
                  onChange={(e) => setCallRemarks(e.target.value)}
                  placeholder="Enter call summary or remarks..."
                  className="tal-field-textarea"
                  maxLength={1000}
                />
              </label>

              <div className="tal-modal-actions">
                <button
                  type="button"
                  className="tal-btn-cancel"
                  onClick={() => setCallLogLead(null)}
                  disabled={savingCallLog}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="tal-btn-submit"
                  disabled={savingCallLog}
                >
                  {savingCallLog ? 'Saving...' : 'Save Call Log'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Schedule Follow-up Modal */}
      {followUpLead && (
        <div
          className="tal-modal-backdrop"
          onClick={() => !savingFollowUp && setFollowUpLead(null)}
        >
          <div className="tal-modal" onClick={(e) => e.stopPropagation()}>
            <div className="tal-modal-header">
              <h2 className="tal-modal-title">
                Schedule Follow-up — {followUpLead.student?.fullName || 'Student'}
              </h2>
              <button
                type="button"
                className="tal-modal-close"
                onClick={() => setFollowUpLead(null)}
                disabled={savingFollowUp}
              >
                ×
              </button>
            </div>
            <form onSubmit={handleSaveFollowUp} className="tal-modal-form">
              <label className="tal-field-label">
                Follow-up Date &amp; Time *
                <input
                  type="datetime-local"
                  value={followUpDate}
                  onChange={(e) => setFollowUpDate(e.target.value)}
                  className="tal-field-input"
                  required
                />
              </label>

              <label className="tal-field-label">
                Time Slot
                <select
                  value={followUpSlot}
                  onChange={(e) => setFollowUpSlot(e.target.value)}
                  className="tal-field-input"
                >
                  <option value="morning">Morning (09:00 AM - 12:00 PM)</option>
                  <option value="afternoon">Afternoon (12:00 PM - 03:30 PM)</option>
                  <option value="evening">Evening (03:30 PM - 07:00 PM)</option>
                </select>
              </label>

              <label className="tal-field-label">
                Notes / Reminder
                <textarea
                  rows="3"
                  value={followUpNotes}
                  onChange={(e) => setFollowUpNotes(e.target.value)}
                  placeholder="Enter follow-up reason or notes..."
                  className="tal-field-textarea"
                  maxLength={1000}
                />
              </label>

              <div className="tal-modal-actions">
                <button
                  type="button"
                  className="tal-btn-cancel"
                  onClick={() => setFollowUpLead(null)}
                  disabled={savingFollowUp}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="tal-btn-submit"
                  disabled={savingFollowUp}
                >
                  {savingFollowUp ? 'Scheduling...' : 'Schedule Follow-up'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}