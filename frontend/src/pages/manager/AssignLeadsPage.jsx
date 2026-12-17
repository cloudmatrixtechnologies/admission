import React, { useState, useEffect, useCallback } from 'react';
import './AssignLeads.css';
import { managerAdminApi } from '../../services/managerAdminApi';

// Initial Mock Unassigned / Assigned Leads
const INITIAL_LEADS = [
  { id: 'AP-1001', name: 'Arun Kumar', college: 'ABC Engineering College', course: 'B.E. CSE', tenth: 85, twelfth: 88, assignedTo: 'Unassigned', collegeAdmin: 'Unassigned', consultationAdmin: 'Unassigned', status: 'Pending' },
  { id: 'AP-1002', name: 'Priya S', college: 'XYZ Arts & Science College', course: 'B.Sc. CS', tenth: 78, twelfth: 82, assignedTo: 'Keerthana', collegeAdmin: 'Unassigned', consultationAdmin: 'Unassigned', status: 'Assigned' },
  { id: 'AP-1003', name: 'Vignesh R', college: 'LMN Engineering College', course: 'B.E. ECE', tenth: 92, twelfth: 90, assignedTo: 'Unassigned', collegeAdmin: 'Unassigned', consultationAdmin: 'Unassigned', status: 'Pending' },
  { id: 'AP-1004', name: 'Kavya M', college: 'ABC Engineering College', course: 'B.E. AI & DS', tenth: 88, twelfth: 91, assignedTo: 'Unassigned', collegeAdmin: 'Unassigned', consultationAdmin: 'Unassigned', status: 'Pending' },
  { id: 'AP-1005', name: 'Dinesh K', college: 'PQR Polytechnic', course: 'Diploma (ME)', tenth: 80, twelfth: 84, assignedTo: 'Unassigned', collegeAdmin: 'Unassigned', consultationAdmin: 'Unassigned', status: 'Pending' },
  { id: 'AP-1006', name: 'Divya S', college: 'XYZ Arts & Science College', course: 'B.Sc. CS', tenth: 86, twelfth: 89, assignedTo: 'Manikandan', collegeAdmin: 'Unassigned', consultationAdmin: 'Unassigned', status: 'Assigned' },
  { id: 'AP-1007', name: 'Suresh R', college: 'LMN Engineering College', course: 'B.E. EEE', tenth: 74, twelfth: 80, assignedTo: 'Unassigned', collegeAdmin: 'Unassigned', consultationAdmin: 'Unassigned', status: 'Pending' },
  { id: 'AP-1008', name: 'Hari Prasath', college: 'ABC Engineering College', course: 'B.Tech IT', tenth: 90, twelfth: 93, assignedTo: 'Unassigned', collegeAdmin: 'Unassigned', consultationAdmin: 'Unassigned', status: 'Pending' },
];

const INITIAL_TELECALLER_OPTIONS = [
  { id: 'TC-01', name: 'Keerthana (keerthana01)', activeLeads: 48 },
  { id: 'TC-02', name: 'Manikandan (mani02)', activeLeads: 52 },
  { id: 'TC-03', name: 'Divya (divya03)', activeLeads: 46 },
  { id: 'TC-04', name: 'Hari (hari05)', activeLeads: 44 },
  { id: 'TC-05', name: 'Priya (priya06)', activeLeads: 40 },
];

const COLLEGE_ADMIN_OPTIONS = [
  { id: 'CA-01', name: 'Dr. Ramesh Babu (ABC Engineering College)', activeLeads: 18 },
  { id: 'CA-02', name: 'Prof. Kavitha N (XYZ Arts & Science College)', activeLeads: 14 },
  { id: 'CA-03', name: 'Dr. Senthil Kumar (LMN Engineering College)', activeLeads: 12 },
  { id: 'CA-04', name: 'Mr. Prabhu D (PQR Polytechnic)', activeLeads: 9 },
];

const CONSULTATION_ADMIN_OPTIONS = [
  { id: 'CN-01', name: 'Meenakshi Sundaram (Engineering Counselling)', activeLeads: 22 },
  { id: 'CN-02', name: 'Karthik Raja (Arts & Science Guidance)', activeLeads: 16 },
  { id: 'CN-03', name: 'Ananya Nair (Career & Polytechnic)', activeLeads: 11 },
];

function normalizeLead(lead, idx = 0) {
  const rawCourse = Array.isArray(lead.interestedCourses)
    ? lead.interestedCourses.join(', ')
    : lead.interestedCourses || lead.selectedCourse || lead.course || '-';

  return {
    id: lead.personalId || lead.id || lead._id || `AP-${1001 + idx}`,
    rawId: lead._id || lead.id || lead.personalId,
    name: lead.student?.name || lead.name || 'Student',
    college: lead.interestedCollege || lead.selectedCollege || lead.college || '-',
    course: rawCourse,
    tenth: lead.student?.tenthPercentage ?? lead.tenthPercentage ?? lead.tenth ?? 0,
    twelfth: lead.student?.twelfthPercentage ?? lead.twelfthPercentage ?? lead.twelfth ?? 0,
    assignedTo:
      lead.assignedTelecaller?.fullName ||
      lead.assignedTelecaller?.name ||
      lead.assignedTo ||
      'Unassigned',
    collegeAdmin:
      lead.collegeAdmin?.fullName ||
      lead.collegeAdmin?.name ||
      lead.collegeAdmin ||
      'Unassigned',
    consultationAdmin:
      lead.consultationAdmin?.fullName ||
      lead.consultationAdmin?.name ||
      lead.consultationAdmin ||
      'Unassigned',
    status: lead.status || 'Pending',
  };
}

export default function AssignLeadsPage() {
  const [leads, setLeads] = useState(INITIAL_LEADS);
  const [telecallerOptions, setTelecallerOptions] = useState(INITIAL_TELECALLER_OPTIONS);
  const [selectedLeadIds, setSelectedLeadIds] = useState([]);
  const [assignTargetType, setAssignTargetType] = useState('telecaller');
  const [selectedAssignee, setSelectedAssignee] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [assignmentFilter, setAssignmentFilter] = useState('All');
  const [collegeFilter, setCollegeFilter] = useState('All Colleges');
  const [submitting, setSubmitting] = useState(false);

  const loadAssignmentData = useCallback(async () => {
    try {
      const [unassignedRes, tcRes] = await Promise.allSettled([
        managerAdminApi.getUnassignedLeads(),
        managerAdminApi.getTelecallers(),
      ]);

      if (unassignedRes.status === 'fulfilled' && unassignedRes.value) {
        const rawList = Array.isArray(unassignedRes.value)
          ? unassignedRes.value
          : unassignedRes.value?.leads || unassignedRes.value?.data || [];
        if (rawList.length > 0) {
          setLeads(rawList.map((item, idx) => normalizeLead(item, idx)));
        }
      }

      if (tcRes.status === 'fulfilled' && tcRes.value) {
        const rawCallers = Array.isArray(tcRes.value)
          ? tcRes.value
          : tcRes.value?.telecallers || tcRes.value?.data || [];
        if (rawCallers.length > 0) {
          setTelecallerOptions(
            rawCallers.map((tc, idx) => ({
              id: tc._id || tc.id || `TC-${idx + 1}`,
              name: tc.fullName || tc.name || 'Telecaller',
              activeLeads: tc.assignedLeads ?? tc.activeLeads ?? 0,
            }))
          );
        }
      }
    } catch {
      // Fallback to initial mock data when backend is unreachable
    }
  }, []);

  useEffect(() => {
    loadAssignmentData();
  }, [loadAssignmentData]);

  const currentOptions =
    assignTargetType === 'collegeAdmin'
      ? COLLEGE_ADMIN_OPTIONS
      : assignTargetType === 'consultationAdmin'
      ? CONSULTATION_ADMIN_OPTIONS
      : telecallerOptions;

  const targetLabel =
    assignTargetType === 'collegeAdmin'
      ? 'College Admin'
      : assignTargetType === 'consultationAdmin'
      ? 'Consultation Admin'
      : 'Telecaller';

  const collegeOptions = [
    'All Colleges',
    ...Array.from(new Set(leads.map((l) => l.college).filter((c) => c && c !== '-'))),
  ];

  const filteredLeads = leads.filter((lead) => {
    const matchesSearch =
      lead.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      lead.id.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesCollege =
      collegeFilter === 'All Colleges' || lead.college === collegeFilter;

    const matchesAssignment =
      assignmentFilter === 'All'
        ? true
        : assignmentFilter === 'Unassigned'
        ? lead.assignedTo === 'Unassigned'
        : lead.assignedTo !== 'Unassigned';

    return matchesSearch && matchesCollege && matchesAssignment;
  });

  const handleSelectAll = (e) => {
    if (e.target.checked) {
      setSelectedLeadIds(filteredLeads.map((item) => item.id));
    } else {
      setSelectedLeadIds([]);
    }
  };

  const handleSelectRow = (id) => {
    if (selectedLeadIds.includes(id)) {
      setSelectedLeadIds(selectedLeadIds.filter((item) => item !== id));
    } else {
      setSelectedLeadIds([...selectedLeadIds, id]);
    }
  };

  const handleAssignSubmit = async () => {
    if (selectedLeadIds.length === 0) {
      alert('Please select at least one lead to assign!');
      return;
    }
    if (!selectedAssignee) {
      alert(`Please select a ${targetLabel.toLowerCase()} from the dropdown!`);
      return;
    }

    const matchedOption = currentOptions.find((opt) => opt.name === selectedAssignee);
    const assigneeName = selectedAssignee.split(' (')[0];
    const isMockSelection = selectedLeadIds.every((id) => String(id).startsWith('AP-'));
    const leadPayloads = leads
      .filter((l) => selectedLeadIds.includes(l.id))
      .map((l) => l.rawId || l.id);

    setSubmitting(true);
    try {
      await managerAdminApi.assignLeads({
        leadIds: leadPayloads,
        targetType: assignTargetType,
        assigneeId: matchedOption?.id,
        assigneeName,
        telecallerId: assignTargetType === 'telecaller' ? matchedOption?.id : undefined,
      });

      await loadAssignmentData();
      alert(`Successfully assigned ${selectedLeadIds.length} lead(s) to ${assigneeName} (${targetLabel})!`);
      setSelectedLeadIds([]);
      setSelectedAssignee('');
    } catch (err) {
      if (!isMockSelection) {
        alert(err?.message || 'Failed to assign leads to backend.');
        return;
      }

      setLeads((prevLeads) =>
        prevLeads.map((lead) => {
          if (!selectedLeadIds.includes(lead.id)) return lead;

          if (assignTargetType === 'collegeAdmin') {
            return {
              ...lead,
              collegeAdmin: assigneeName,
              status: 'Assigned',
            };
          }

          if (assignTargetType === 'consultationAdmin') {
            return {
              ...lead,
              consultationAdmin: assigneeName,
              status: 'Assigned',
            };
          }

          return {
            ...lead,
            assignedTo: assigneeName,
            status: 'Assigned',
          };
        })
      );

      alert(`Successfully assigned ${selectedLeadIds.length} lead(s) to ${assigneeName} (${targetLabel})!`);
      setSelectedLeadIds([]);
      setSelectedAssignee('');
    } finally {
      setSubmitting(false);
    }
  };

  const unassignedCount = leads.filter((l) => l.assignedTo === 'Unassigned').length;
  const assignedCount = leads.filter((l) => l.assignedTo !== 'Unassigned').length;

  return (
    <div className="asl-container">
      {/* Title & Breadcrumb */}
      <div>
        <h1 className="asl-title">Assign Leads</h1>
        <p className="asl-breadcrumb">Admizan Panel / Manager Admin / Assign Leads</p>
      </div>

      {/* 3 Metric Cards */}
      <div className="asl-stats-grid">
        <div className="asl-stat-card">
          <div>
            <p className="asl-stat-label">Unassigned Leads</p>
            <h3 className="asl-stat-val val-red">{unassignedCount}</h3>
          </div>
          <div className="asl-stat-icon icon-red">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="8" x2="12" y2="12" />
              <line x1="12" y1="16" x2="12.01" y2="16" />
            </svg>
          </div>
        </div>

        <div className="asl-stat-card">
          <div>
            <p className="asl-stat-label">Assigned Leads</p>
            <h3 className="asl-stat-val val-green">{assignedCount}</h3>
          </div>
          <div className="asl-stat-icon icon-green">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
              <polyline points="22 4 12 14.01 9 11.01" />
            </svg>
          </div>
        </div>

        <div className="asl-stat-card">
          <div>
            <p className="asl-stat-label">Active Telecallers</p>
            <h3 className="asl-stat-val val-blue">{telecallerOptions.length}</h3>
          </div>
          <div className="asl-stat-icon icon-blue">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
              <circle cx="9" cy="7" r="4" />
              <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
              <path d="M16 3.13a4 4 0 0 1 0 7.75" />
            </svg>
          </div>
        </div>
      </div>

      {/* Bulk Action & Selection Bar */}
      <div className="asl-assign-bar">
        <div className="asl-assign-info">
          <div className="asl-assign-icon-circle">
            <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
              <circle cx="9" cy="7" r="4" />
            </svg>
          </div>
          <div>
            <h4 className="asl-selected-heading">
              Selected Leads: <span className="asl-selected-count">{selectedLeadIds.length}</span>
            </h4>
            <p className="asl-selected-sub">
              Choose a {targetLabel.toLowerCase()} to allocate the checked students.
            </p>
          </div>
        </div>

        <div className="asl-assign-controls">
          <select
            value={assignTargetType}
            onChange={(e) => {
              setAssignTargetType(e.target.value);
              setSelectedAssignee('');
            }}
            className="asl-select"
          >
            <option value="telecaller">Telecaller</option>
            <option value="collegeAdmin">College Admin</option>
            <option value="consultationAdmin">Consultation Admin</option>
          </select>

          <select
            value={selectedAssignee}
            onChange={(e) => setSelectedAssignee(e.target.value)}
            className="asl-select-telecaller"
          >
            <option value="">-- Choose {targetLabel} --</option>
            {currentOptions.map((item) => (
              <option key={item.id} value={item.name}>
                {item.name} ({item.activeLeads} leads active)
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={handleAssignSubmit}
            disabled={submitting || selectedLeadIds.length === 0 || !selectedAssignee}
            className="asl-btn-submit"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="20 6 9 17 4 12" />
            </svg>
            <span>{submitting ? 'Assigning...' : 'Assign Selected Leads'}</span>
          </button>
        </div>
      </div>

      {/* Filter Row */}
      <div className="asl-filter-card">
        <div className="asl-search-box">
          <svg className="asl-search-icon" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="11" cy="11" r="8" />
            <path d="m21 21-4.3-4.3" />
          </svg>
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search student name or Lead ID..."
            className="asl-search-input"
          />
        </div>

        <select
          value={assignmentFilter}
          onChange={(e) => setAssignmentFilter(e.target.value)}
          className="asl-select"
        >
          <option value="All">All Lead Status</option>
          <option value="Unassigned">Unassigned Only</option>
          <option value="Assigned">Assigned Only</option>
        </select>

        <select
          value={collegeFilter}
          onChange={(e) => setCollegeFilter(e.target.value)}
          className="asl-select"
        >
          {collegeOptions.map((col) => (
            <option key={col} value={col}>
              {col}
            </option>
          ))}
        </select>

        <button
          type="button"
          onClick={() => {
            setSearchTerm('');
            setAssignmentFilter('All');
            setCollegeFilter('All Colleges');
            setSelectedLeadIds([]);
          }}
          className="asl-reset-btn"
        >
          Reset
        </button>
      </div>

      {/* Table Container */}
      <div className="asl-table-card">
        <div className="asl-table-scroll">
          <table className="asl-table">
            <thead>
              <tr>
                <th className="asl-th-check">
                  <input
                    type="checkbox"
                    checked={filteredLeads.length > 0 && selectedLeadIds.length === filteredLeads.length}
                    onChange={handleSelectAll}
                    className="asl-checkbox"
                  />
                </th>
                <th>Lead ID</th>
                <th>Student Name</th>
                <th>Target College</th>
                <th>Course</th>
                <th>10th / 12th (%)</th>
                <th>Assigned Telecaller</th>
                <th>College Admin</th>
                <th>Consultation Admin</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {filteredLeads.length > 0 ? (
                filteredLeads.map((lead) => {
                  const isSelected = selectedLeadIds.includes(lead.id);
                  const isUnassigned = lead.assignedTo === 'Unassigned';
                  const collegeAdminName = lead.collegeAdmin || 'Unassigned';
                  const consultationAdminName = lead.consultationAdmin || 'Unassigned';
                  return (
                    <tr
                      key={lead.id}
                      className={`asl-tr ${isSelected ? 'selected' : ''}`}
                    >
                      <td className="asl-td-check">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => handleSelectRow(lead.id)}
                          className="asl-checkbox"
                        />
                      </td>
                      <td className="asl-td-id">{lead.id}</td>
                      <td className="asl-td-name">{lead.name}</td>
                      <td className="asl-td-muted">{lead.college}</td>
                      <td className="asl-td-course">{lead.course}</td>
                      <td>{lead.tenth}% / {lead.twelfth}%</td>
                      <td>
                        <span className={`asl-tc-text ${isUnassigned ? 'unassigned' : 'assigned'}`}>
                          {lead.assignedTo}
                        </span>
                      </td>
                      <td>
                        <span className={`asl-tc-text ${collegeAdminName === 'Unassigned' ? 'unassigned' : 'assigned'}`}>
                          {collegeAdminName}
                        </span>
                      </td>
                      <td>
                        <span className={`asl-tc-text ${consultationAdminName === 'Unassigned' ? 'unassigned' : 'assigned'}`}>
                          {consultationAdminName}
                        </span>
                      </td>
                      <td>
                        <span className={`asl-badge ${isUnassigned && collegeAdminName === 'Unassigned' && consultationAdminName === 'Unassigned' ? 'unassigned' : 'assigned'}`}>
                          {lead.status}
                        </span>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan="10" className="asl-empty-cell">
                    No leads found matching your criteria.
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