import React, { useState } from 'react';
import './AllLeads.css';

const DEFAULT_LEADS = [
  { id: 'AP-1001', name: 'Arun Kumar', college: 'ABC Engineering College', course: 'B.E. CSE', tenth: '85', twelfth: '88', status: 'Pending' },
  { id: 'AP-1002', name: 'Priya S', college: 'XYZ Arts & Science College', course: 'B.Sc. CS', tenth: '78', twelfth: '82', status: 'Accepted' },
  { id: 'AP-1003', name: 'Vignesh R', college: 'LMN Engineering College', course: 'B.E. ECE', tenth: '92', twelfth: '90', status: 'Rejected' },
  { id: 'AP-1004', name: 'Kavya M', college: 'ABC Engineering College', course: 'B.E. AI & DS', tenth: '88', twelfth: '91', status: 'Pending' },
  { id: 'AP-1005', name: 'Dinesh K', college: 'PQR Polytechnic', course: 'Diploma (ME)', tenth: '80', twelfth: '-', status: 'Pending' },
  { id: 'AP-1006', name: 'Divya S', college: 'XYZ Arts & Science College', course: 'B.Sc. CS', tenth: '86', twelfth: '89', status: 'Accepted' },
  { id: 'AP-1007', name: 'Suresh R', college: 'LMN Engineering College', course: 'B.E. EEE', tenth: '74', twelfth: '80', status: 'In Progress' },
  { id: 'AP-1008', name: 'Hari Prasath', college: 'ABC Engineering College', course: 'B.Tech IT', tenth: '90', twelfth: '93', status: 'Pending' },
  { id: 'AP-1009', name: 'Keerthana S', college: 'XYZ Arts & Science College', course: 'B.Sc. IT', tenth: '82', twelfth: '85', status: 'Accepted' },
  { id: 'AP-1010', name: 'Manikandan K', college: 'PQR Polytechnic', course: 'Diploma (CE)', tenth: '76', twelfth: '79', status: 'Rejected' },
];

export default function AllLeadsPage() {
  const [leads] = useState(DEFAULT_LEADS);
  const [searchTerm, setSearchTerm] = useState('');
  const [collegeFilter, setCollegeFilter] = useState('All Colleges');
  const [courseFilter, setCourseFilter] = useState('All Courses');
  const [statusFilter, setStatusFilter] = useState('All Status');

  const filtered = leads.filter((item) => {
    const matchesSearch =
      item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.id.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesCollege =
      collegeFilter === 'All Colleges' || item.college === collegeFilter;

    const matchesCourse =
      courseFilter === 'All Courses' || item.course === courseFilter;

    const matchesStatus =
      statusFilter === 'All Status' || item.status === statusFilter;

    return matchesSearch && matchesCollege && matchesCourse && matchesStatus;
  });

  const getStatusClass = (status) => {
    switch (status) {
      case 'Accepted':
        return 'accepted';
      case 'Rejected':
        return 'rejected';
      case 'In Progress':
        return 'in-progress';
      default:
        return 'pending';
    }
  };

  return (
    <div className="al-container">
      <div>
        <h1 className="al-header-title">All Leads</h1>
        <p className="al-header-sub">Admizan Panel / Manager Admin / All Leads</p>
      </div>

      {/* 4 Metric Cards */}
      <div className="al-metrics-grid">
        <div className="al-metric-card">
          <div>
            <p className="al-metric-label">Total Leads</p>
            <h3 className="al-metric-val metric-blue">1,248</h3>
          </div>
          <div className="al-metric-icon icon-blue">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
              <circle cx="9" cy="7" r="4" />
              <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
              <path d="M16 3.13a4 4 0 0 1 0 7.75" />
            </svg>
          </div>
        </div>

        <div className="al-metric-card">
          <div>
            <p className="al-metric-label">New Leads</p>
            <h3 className="al-metric-val metric-green">318</h3>
          </div>
          <div className="al-metric-icon icon-green">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
              <circle cx="9" cy="7" r="4" />
              <line x1="19" y1="8" x2="19" y2="14" />
              <line x1="22" y1="11" x2="16" y2="11" />
            </svg>
          </div>
        </div>

        <div className="al-metric-card">
          <div>
            <p className="al-metric-label">In Progress</p>
            <h3 className="al-metric-val metric-amber">362</h3>
          </div>
          <div className="al-metric-icon icon-amber">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
            </svg>
          </div>
        </div>

        <div className="al-metric-card">
          <div>
            <p className="al-metric-label">Converted</p>
            <h3 className="al-metric-val metric-purple">568</h3>
          </div>
          <div className="al-metric-icon icon-purple">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="23 6 13.5 15.5 8.5 10.5 1 18" />
              <polyline points="17 6 23 6 23 12" />
            </svg>
          </div>
        </div>
      </div>

      {/* Filter Row */}
      <div className="al-filter-bar">
        <div className="al-search-box">
          <svg className="al-search-icon" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="11" cy="11" r="8" />
            <path d="m21 21-4.3-4.3" />
          </svg>
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search by name or Personal ID..."
            className="al-search-input"
          />
        </div>

        <select
          value={collegeFilter}
          onChange={(e) => setCollegeFilter(e.target.value)}
          className="al-select"
        >
          <option>All Colleges</option>
          <option>ABC Engineering College</option>
          <option>XYZ Arts &amp; Science College</option>
          <option>LMN Engineering College</option>
          <option>PQR Polytechnic</option>
        </select>

        <select
          value={courseFilter}
          onChange={(e) => setCourseFilter(e.target.value)}
          className="al-select"
        >
          <option>All Courses</option>
          <option>B.E. CSE</option>
          <option>B.Sc. CS</option>
          <option>B.E. ECE</option>
          <option>B.E. AI &amp; DS</option>
          <option>B.Tech IT</option>
          <option>Diploma (ME)</option>
          <option>Diploma (CE)</option>
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="al-select"
        >
          <option>All Status</option>
          <option>Pending</option>
          <option>Accepted</option>
          <option>Rejected</option>
          <option>In Progress</option>
        </select>

        <button
          type="button"
          onClick={() => {
            setSearchTerm('');
            setCollegeFilter('All Colleges');
            setCourseFilter('All Courses');
            setStatusFilter('All Status');
          }}
          className="al-reset-btn"
        >
          Reset
        </button>
      </div>

      {/* Leads Table Card */}
      <div className="al-table-card">
        <div className="al-table-scroll">
          <table className="al-table">
            <thead>
              <tr>
                <th className="al-th-first">Personal ID</th>
                <th>Student Name</th>
                <th>Selected College</th>
                <th>Course</th>
                <th>10th (%)</th>
                <th>12th (%)</th>
                <th>Status</th>
                <th className="al-th-last">Action</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((lead) => (
                <tr key={lead.id} className="al-tr">
                  <td className="al-td al-td-first al-td-bold">{lead.id}</td>
                  <td className="al-td al-td-semi">{lead.name}</td>
                  <td className="al-td al-td-muted">{lead.college}</td>
                  <td className="al-td al-td-course">{lead.course}</td>
                  <td className="al-td">{lead.tenth}%</td>
                  <td className="al-td">{lead.twelfth === '-' ? '-' : `${lead.twelfth}%`}</td>
                  <td className="al-td">
                    <span className={`al-status-badge ${getStatusClass(lead.status)}`}>
                      {lead.status}
                    </span>
                  </td>
                  <td className="al-td al-td-last">
                    <button
                      type="button"
                      onClick={() => alert(`Viewing lead: ${lead.name} (${lead.id})`)}
                      className="al-view-btn"
                    >
                      View
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Footer Pagination */}
        <div className="al-pagination-footer">
          <span>Showing 1 to {filtered.length} of 1,248 leads</span>
          <div className="al-pagination-controls">
            <button type="button" className="al-page-btn">&lt;</button>
            <button type="button" className="al-page-btn active">1</button>
            <button type="button" className="al-page-btn">2</button>
            <button type="button" className="al-page-btn">3</button>
            <span className="al-page-dots">...</span>
            <button type="button" className="al-page-btn">125</button>
            <button type="button" className="al-page-btn">&gt;</button>
          </div>
        </div>
      </div>
    </div>
  );
}