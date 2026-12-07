import React, { useState } from 'react';
import './CreateAdminAccountPage.css';

const COLLEGE_OPTIONS = [
  'ABC Engineering College',
  'LMN Engineering College',
  'AVS Engineering College',
];

const CONSULTANCY_OPTIONS = [
  'XYZ Educational Consultancy',
  'PQR Educational Consultancy',
  'Vertex Career Guidance',
];

export default function CreateAdminAccountPage({ onBack, onAccountCreated }) {
  // 'selector' | 'College Admin' | 'Consultation Admin'
  const [stepPage, setStepPage] = useState('selector');
  const [accountType, setAccountType] = useState('College Admin');

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [temporaryPassword, setTemporaryPassword] = useState('PM7@kL9#');
  const [assignedInstitution, setAssignedInstitution] = useState('');
  const [roleFocus, setRoleFocus] = useState('');
  const [isActive, setIsActive] = useState(true);

  const [permissions] = useState({
    viewLeads: true,
    manageApplications: true,
    updateStatus: true,
    manageCollegeDetails: true,
    accessReports: true,
    manageOtherAdmins: false,
  });

  const generateNewPassword = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789@#$';
    let result = '';
    for (let i = 0; i < 8; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setTemporaryPassword(result);
  };

  const handleOpenRolePage = (type) => {
    setAccountType(type);
    setAssignedInstitution('');
    setRoleFocus('');
    setStepPage(type);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!fullName || !email || !username || !assignedInstitution) {
      alert('Please fill all mandatory fields!');
      return;
    }

    const newAccount = {
      id: `ADM-${Math.floor(1000 + Math.random() * 9000)}`,
      name: fullName,
      username: username,
      email: email,
      type: accountType,
      assigned: assignedInstitution,
      scope:
        roleFocus ||
        (accountType === 'College Admin' ? 'All Departments' : 'Tamil Nadu'),
      status: isActive ? 'Active' : 'Inactive',
      created:
        new Date().toLocaleDateString('en-GB', {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
        }) + ', 11:30 AM',
      lastLogin: 'Never logged in',
      permissions: permissions,
    };

    if (onAccountCreated) {
      onAccountCreated(newAccount);
    }
  };

  return (
    <div className="caap-wrapper">
      <div>
        <button
          type="button"
          onClick={() => (stepPage === 'selector' ? onBack && onBack() : setStepPage('selector'))}
          className="caap-back-btn"
        >
          <svg
            className="caap-back-arrow"
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <line x1="19" y1="12" x2="5" y2="12" />
            <polyline points="12 19 5 12 12 5" />
          </svg>
          <span>
            {stepPage === 'selector' ? 'Back to Admin Accounts' : 'Back to Account Type'}
          </span>
        </button>

        <h1 className="aa-title">
          {stepPage === 'selector'
            ? 'Create Admin Account'
            : `Create ${stepPage} Account`}
        </h1>
        <p className="aa-breadcrumb">
          Admission Panel / Super Admin / Admin Accounts /{' '}
          {stepPage === 'selector' ? 'Select Account Type' : stepPage}
        </p>
      </div>

      {/* SEPARATE STEP 1: CHOOSE COLLEGE ADMIN OR CONSULTATION ADMIN PAGE */}
      {stepPage === 'selector' && (
        <div className="ca-card">
          <div className="ca-header">
            <div className="ca-icon-box">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                <circle cx="9" cy="7" r="4" />
                <line x1="19" y1="8" x2="19" y2="14" />
                <line x1="22" y1="11" x2="16" y2="11" />
              </svg>
            </div>
            <div>
              <h2 className="ca-section-title">Choose Account Type</h2>
              <p className="ca-section-sub">
                Select a role to open its separate account creation form.
              </p>
            </div>
          </div>

          <div className="ca-split-selector">
            <div
              onClick={() => handleOpenRolePage('College Admin')}
              className="ca-split-card college"
            >
              <div className="ca-split-badge college">CA</div>
              <h3 className="ca-split-title">College Admin</h3>
              <p className="ca-split-desc">
                Manage college admissions, course quota, and student applications.
              </p>
              <span className="ca-split-cta college">Fill College Admin Form →</span>
            </div>

            <div
              onClick={() => handleOpenRolePage('Consultation Admin')}
              className="ca-split-card consult"
            >
              <div className="ca-split-badge consult">CN</div>
              <h3 className="ca-split-title">Consultation Admin</h3>
              <p className="ca-split-desc">
                Manage consultancy leads, counselling region, and student guidance.
              </p>
              <span className="ca-split-cta consult">Fill Consultation Admin Form →</span>
            </div>
          </div>
        </div>
      )}

      {/* SEPARATE STEP 2: DEDICATED PAGE FOR COLLEGE ADMIN OR CONSULTATION ADMIN */}
      {stepPage !== 'selector' && (
        <div className="ca-card">
          <div className="ca-header ca-header-split">
            <div className="ca-header-left">
              <div className="ca-icon-box">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                  <circle cx="9" cy="7" r="4" />
                  <line x1="19" y1="8" x2="19" y2="14" />
                  <line x1="22" y1="11" x2="16" y2="11" />
                </svg>
              </div>
              <div>
                <h2 className="ca-section-title">{accountType} — Account Details</h2>
                <p className="ca-section-sub">
                  {accountType === 'College Admin'
                    ? 'Dedicated form for creating a College Admin login account.'
                    : 'Dedicated form for creating a Consultation Admin login account.'}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() =>
                handleOpenRolePage(
                  accountType === 'College Admin' ? 'Consultation Admin' : 'College Admin'
                )
              }
              className="ca-switch-role-btn"
            >
              Switch to {accountType === 'College Admin' ? 'Consultation Admin' : 'College Admin'}
            </button>
          </div>

          <form onSubmit={handleSubmit} className="caap-form">
            {accountType === 'College Admin' ? (
              <div className="ca-role-box college">
                <p className="ca-role-box-title">College Admin Details</p>
                <div className="caap-row-2">
                  <div>
                    <label className="ca-label">Assign College *</label>
                    <select
                      value={assignedInstitution}
                      onChange={(e) => setAssignedInstitution(e.target.value)}
                      required
                      className="ca-input"
                    >
                      <option value="">Select college</option>
                      {COLLEGE_OPTIONS.map((col) => (
                        <option key={col} value={col}>
                          {col}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="ca-label">Admission Wing / Quota</label>
                    <input
                      type="text"
                      value={roleFocus}
                      onChange={(e) => setRoleFocus(e.target.value)}
                      placeholder="e.g. B.E / B.Tech Admissions"
                      className="ca-input"
                    />
                  </div>
                </div>
              </div>
            ) : (
              <div className="ca-role-box consult">
                <p className="ca-role-box-title">Consultation Admin Details</p>
                <div className="caap-row-2">
                  <div>
                    <label className="ca-label">Assign Consultancy *</label>
                    <select
                      value={assignedInstitution}
                      onChange={(e) => setAssignedInstitution(e.target.value)}
                      required
                      className="ca-input"
                    >
                      <option value="">Select consultancy</option>
                      {CONSULTANCY_OPTIONS.map((cons) => (
                        <option key={cons} value={cons}>
                          {cons}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="ca-label">Guidance / Counselling Zone</label>
                    <input
                      type="text"
                      value={roleFocus}
                      onChange={(e) => setRoleFocus(e.target.value)}
                      placeholder="e.g. Tamil Nadu Student Guidance"
                      className="ca-input"
                    />
                  </div>
                </div>
              </div>
            )}

            <div className="ca-grid-2">
              <div>
                <label className="ca-label">Full Name *</label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Enter full name"
                  required
                  className="ca-input"
                />
              </div>
              <div>
                <label className="ca-label">Email ID *</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter email address"
                  required
                  className="ca-input"
                />
              </div>
            </div>

            <div className="ca-grid-2">
              <div>
                <label className="ca-label">Username *</label>
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Enter username"
                  required
                  className="ca-input"
                />
                <p className="caap-hint-muted">
                  Only letters, numbers and underscore allowed.
                </p>
              </div>
              <div>
                <label className="ca-label">Temporary Password *</label>
                <div className="caap-pass-wrap">
                  <input
                    type="text"
                    readOnly
                    value={temporaryPassword}
                    className="ca-input caap-pass-input"
                  />
                  <button
                    type="button"
                    onClick={generateNewPassword}
                    title="Generate new temporary password"
                    className="caap-pass-refresh-btn"
                  >
                    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <polyline points="23 4 23 10 17 10" />
                      <polyline points="1 20 1 14 7 14" />
                      <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15" />
                    </svg>
                  </button>
                </div>
                <p className="caap-hint-primary">
                  You can change the password or generate a new one.
                </p>
              </div>
            </div>

            <div className="ca-grid-2 caap-align-center">
              <div>
                <label className="ca-label">Account Role</label>
                <input
                  type="text"
                  readOnly
                  value={accountType}
                  className="ca-input caap-role-readonly"
                />
              </div>
              <div>
                <label className="ca-label">Status</label>
                <div className="caap-status-row">
                  <button
                    type="button"
                    onClick={() => setIsActive(!isActive)}
                    className={`caap-toggle-btn ${isActive ? 'active' : ''}`}
                  >
                    <div className={`caap-toggle-knob ${isActive ? 'active' : ''}`} />
                  </button>
                  <span className="caap-status-text">
                    {isActive ? 'Active' : 'Inactive'}
                  </span>
                </div>
              </div>
            </div>

            {/* Form Actions */}
            <div className="caap-footer">
              <button
                type="button"
                onClick={() => setStepPage('selector')}
                className="caap-cancel-btn"
              >
                Cancel
              </button>
              <button type="submit" className="caap-submit-btn">
                Create Account
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}