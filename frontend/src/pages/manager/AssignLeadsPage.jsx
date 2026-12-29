import React, { useState, useEffect, useCallback } from 'react';
import './AssignLeads.css';
import { managerAdminApi } from '../../services/managerAdminApi';
import { request } from '../../services/apiClient';

const extractLeads = (res) => {
  if (!res) return [];
  if (Array.isArray(res)) return res;
  const payload = res?.data ?? res;
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.leads)) return payload.leads;
  if (Array.isArray(payload?.unassignedLeads)) return payload.unassignedLeads;
  if (Array.isArray(payload?.assignedLeads)) return payload.assignedLeads;
  if (Array.isArray(res?.leads)) return res.leads;
  return [];
};

const extractUsers = (res, keys = []) => {
  if (!res) return [];
  if (Array.isArray(res)) return res;
  const payload = res?.data ?? res;
  if (Array.isArray(payload)) return payload;
  for (const k of keys) {
    if (Array.isArray(payload?.[k])) return payload[k];
    if (Array.isArray(res?.[k])) return res[k];
  }
  return [];
};

const normalizeRoleKey = (role = '') =>
  String(role).replace(/[\s_-]+/g, '').toLowerCase();

function normalizeLead(lead, idx = 0) {
  const rawId = lead._id || lead.id || lead.personalId || `LEAD-${idx + 1}`;

  const rawCourse = Array.isArray(lead.interestedCourses)
    ? lead.interestedCourses
        .map((c) => (typeof c === 'object' && c !== null ? c.name || c.courseName : c))
        .filter(Boolean)
        .join(', ')
    : lead.interestedCourses || lead.selectedCourse || lead.course || '-';

  const firstCollege = Array.isArray(lead.interestedColleges)
    ? lead.interestedColleges[0]
    : null;

  const collegeSource = firstCollege ?? lead.interestedCollege;
  const collegeName =
    typeof collegeSource === 'object' && collegeSource !== null
      ? collegeSource.name || collegeSource.collegeName || '-'
      : collegeSource || lead.selectedCollege || lead.college || '-';

  const studentObj =
    typeof lead.student === 'object' && lead.student !== null ? lead.student : null;

  return {
    id: lead.personalId || studentObj?.studentId || rawId,
    rawId,
    name: studentObj?.fullName || studentObj?.name || lead.fullName || lead.name || 'Student',
    college: collegeName,
    course: rawCourse || '-',
    tenth: studentObj?.tenthPercentage ?? lead.tenthPercentage ?? lead.tenth ?? 0,
    twelfth: studentObj?.twelfthPercentage ?? lead.twelfthPercentage ?? lead.twelfth ?? 0,
    assignedTo:
      lead.assignedTelecaller?.fullName ||
      lead.assignedTelecaller?.name ||
      lead.assignedTo ||
      'Unassigned',
    collegeAdmin:
      lead.assignedAdminRole === 'collegeAdmin'
        ? lead.assignedAdmin?.fullName || lead.assignedAdmin?.name || 'Assigned'
        : lead.collegeAdmin?.fullName || lead.collegeAdmin?.name || lead.collegeAdmin || 'Unassigned',
    consultationAdmin:
      lead.assignedAdminRole === 'consultationAdmin'
        ? lead.assignedAdmin?.fullName || lead.assignedAdmin?.name || 'Assigned'
        : lead.consultationAdmin?.fullName ||
          lead.consultationAdmin?.name ||
          lead.consultationAdmin ||
          'Unassigned',
    status: lead.status || 'Pending',
  };
}

async function fetchAdminsFromApi() {
  const endpoints = [
    '/managerAdmin/admins',
    '/superAdmin/admins',
    '/admins',
  ];

  for (const path of endpoints) {
    try {
      const res = await request(path, { method: 'GET' });
      const list = extractUsers(res, ['admins', 'users', 'staff', 'items']);
      if (list.length > 0) return list;
    } catch {
      // Try next endpoint if this one is not present
    }
  }
  return [];
}

export default function AssignLeadsPage() {
  const [leads, setLeads] = useState([]);
  const [telecallerOptions, setTelecallerOptions] = useState([]);
  const [adminOptions, setAdminOptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedLeadIds, setSelectedLeadIds] = useState([]);
  const [assignTargetType, setAssignTargetType] = useState('telecaller');
  const [selectedAssignee, setSelectedAssignee] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [assignmentFilter, setAssignmentFilter] = useState('All');
  const [collegeFilter, setCollegeFilter] = useState('All Colleges');
  const [submitting, setSubmitting] = useState(false);

  const loadAssignmentData = useCallback(async () => {
    setLoading(true);
    try {
      const [unassignedRes, assignedRes, tcRes, adminList] = await Promise.allSettled([
        managerAdminApi.getUnassignedLeads(),
        managerAdminApi.getAssignedLeads(),
        managerAdminApi.getTelecallers(),
        fetchAdminsFromApi(),
      ]);

      const unassignedList =
        unassignedRes.status === 'fulfilled'
          ? extractLeads(unassignedRes.value)
          : [];
      const assignedList =
        assignedRes.status === 'fulfilled'
          ? extractLeads(assignedRes.value)
          : [];

      const mergedMap = new Map();
      [...unassignedList, ...assignedList].forEach((item, idx) => {
        const key = String(item?._id || item?.id || item?.personalId || `IDX-${idx}`);
        if (!mergedMap.has(key)) {
          mergedMap.set(key, item);
        }
      });

      setLeads(
        Array.from(mergedMap.values()).map((item, idx) => normalizeLead(item, idx))
      );

      if (tcRes.status === 'fulfilled' && tcRes.value) {
        const rawCallers = extractUsers(tcRes.value, ['telecallers', 'users']);
        setTelecallerOptions(
          rawCallers.map((tc, idx) => ({
            id: tc._id || tc.id || `TC-${idx + 1}`,
            name: tc.fullName || tc.name || 'Telecaller',
            role: 'telecaller',
            mobileNumber: tc.mobileNumber || tc.mobile || '',
            activeLeads: tc.assignedLeads ?? tc.activeLeads ?? 0,
          }))
        );
      } else {
        setTelecallerOptions([]);
      }

      const rawAdmins =
        adminList.status === 'fulfilled' && Array.isArray(adminList.value)
          ? adminList.value
          : [];

      const dedupAdmins = new Map();
      rawAdmins.forEach((adm, idx) => {
        const roleKey = normalizeRoleKey(adm?.role || adm?.adminRole || 'collegeAdmin');
        if (roleKey === 'telecaller') return;
        const id = String(adm?._id || adm?.id || adm?.email || adm?.mobileNumber || `ADM-${idx + 1}`);
        dedupAdmins.set(`${roleKey}:${id}`, {
          id,
          name: adm?.fullName || adm?.name || 'Admin',
          role: adm?.role || adm?.adminRole || 'collegeAdmin',
          roleKey,
          mobileNumber: adm?.mobileNumber || adm?.mobile || '',
          activeLeads: adm?.assignedLeads ?? adm?.activeLeads ?? 0,
        });
      });

      setAdminOptions(Array.from(dedupAdmins.values()));
    } catch {
      setLeads([]);
      setTelecallerOptions([]);
      setAdminOptions([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAssignmentData();
  }, [loadAssignmentData]);

  const currentOptions =
    assignTargetType === 'telecaller'
      ? telecallerOptions
      : adminOptions.filter((adm) => {
          const rk = adm.roleKey || normalizeRoleKey(adm.role);
          if (assignTargetType === 'collegeAdmin') {
            return rk === 'collegeadmin' || rk === 'collegestaff';
          }
          if (assignTargetType === 'consultationAdmin') {
            return rk === 'consultationadmin' || rk === 'consultationstaff';
          }
          return true;
        });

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
      String(lead.id).toLowerCase().includes(searchTerm.toLowerCase());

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
      setSelectedLeadIds(filteredLeads.map((item) => item.rawId));
    } else {
      setSelectedLeadIds([]);
    }
  };

  const handleSelectRow = (rawId) => {
    if (selectedLeadIds.includes(rawId)) {
      setSelectedLeadIds(selectedLeadIds.filter((item) => item !== rawId));
    } else {
      setSelectedLeadIds([...selectedLeadIds, rawId]);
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

    const matchedOption = currentOptions.find((opt) => opt.id === selectedAssignee);
    const assigneeName = matchedOption?.name || '';

    setSubmitting(true);
    try {
      await managerAdminApi.assignLeads({
        leadIds: selectedLeadIds,
        targetType: assignTargetType,
        adminRole: assignTargetType !== 'telecaller' ? assignTargetType : undefined,
        assigneeId: matchedOption?.id || selectedAssignee,
        assigneeName,
        telecallerId:
          assignTargetType === 'telecaller'
            ? matchedOption?.id || selectedAssignee
            : undefined,
      });

      await loadAssignmentData();
      alert(
        `Successfully assigned ${selectedLeadIds.length} lead(s) to ${assigneeName} (${targetLabel})!`
      );
      setSelectedLeadIds([]);
      setSelectedAssignee('');
    } catch (err) {
      alert(err?.message || 'Failed to assign leads to backend.');
    } finally {
      setSubmitting(false);
    }
  };

  const unassignedCount = leads.filter((l) => l.assignedTo === 'Unassigned').length;
  const assignedCount = leads.filter((l) => l.assignedTo !== 'Unassigned').length;

  return (
    <div className="asl-container">
      <div>
        <h1 className="asl-title">Assign Leads</h1>
        <p className="asl-breadcrumb">Admizan Panel / Manager Admin / Assign Leads</p>
      </div>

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
              <option key={item.id} value={item.id}>
                {item.name}
                {item.mobileNumber ? ` (${item.mobileNumber})` : ''} — {item.activeLeads} leads active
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
              {loading ? (
                <tr>
                  <td colSpan="10" className="asl-empty-cell">
                    Loading leads...
                  </td>
                </tr>
              ) : filteredLeads.length > 0 ? (
                filteredLeads.map((lead) => {
                  const isSelected = selectedLeadIds.includes(lead.rawId);
                  const isUnassigned = lead.assignedTo === 'Unassigned';
                  const collegeAdminName = lead.collegeAdmin || 'Unassigned';
                  const consultationAdminName = lead.consultationAdmin || 'Unassigned';
                  return (
                    <tr key={lead.rawId} className={`asl-tr ${isSelected ? 'selected' : ''}`}>
                      <td className="asl-td-check">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => handleSelectRow(lead.rawId)}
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
                    No leads available in the database yet.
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