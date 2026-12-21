import React, { useState } from 'react';
import './CreateAdminAccountPage.css';
import { superAdminApi } from '../../services/superAdminApi';

const ADMIN_TYPES = ['Manager Admin', 'College Admin', 'Consultation Admin'];

const ROLE_API_MAP = {
  'Manager Admin': 'managerAdmin',
  'College Admin': 'collegeAdmin',
  'Consultation Admin': 'consultationAdmin',
};

const INITIAL_COLLEGES = [
  'ABC Engineering College',
  'LMN Engineering College',
  'AVS Engineering College',
];

const DEFAULT_ROLE_PROFILES = {
  'Manager Admin': {
    fullName: 'Gopal',
    email: 'gopal.manager@admizan.com',
    mobile: '9876543211',
    password: 'Gopal@123',
    supervisionBox: 'Telecallers Supervision (Head Office)',
  },
  'College Admin': {
    fullName: 'Prakash',
    email: 'prakash.college@admizan.com',
    mobile: '9876543213',
    password: 'Prakash@123',
    college: 'AVS Engineering College',
  },
  'Consultation Admin': {
    fullName: 'Rajendran',
    email: 'rajendran.consult@admizan.com',
    mobile: '9876543214',
    password: 'Rajendran@123',
    college: 'ABC Engineering College',
  },
};

export default function CreateAdminAccountPage({ onBack, onAccountCreated }) {
  const [stepPage, setStepPage] = useState('selector');
  const [accountType, setAccountType] = useState('Manager Admin');

  const [fullName, setFullName] = useState('');
  const [mobileNumber, setMobileNumber] = useState('');
  const [email, setEmail] = useState('');
  const [passwordMode, setPasswordMode] = useState('manual');
  const [temporaryPassword, setTemporaryPassword] = useState('PM7@kL9#');
  const [isActive, setIsActive] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const [managerSupervision, setManagerSupervision] = useState(
    'Telecallers Supervision (Head Office)'
  );

  const [collegeOptions, setCollegeOptions] = useState(INITIAL_COLLEGES);
  const [collegeInput, setCollegeInput] = useState('');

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
    setPasswordMode('manual');
  };

  const handleOpenRolePage = (type) => {
    const profile = DEFAULT_ROLE_PROFILES[type] || {};
    setAccountType(type);
    setFullName(profile.fullName || '');
    setEmail(profile.email || '');
    setMobileNumber(profile.mobile || '');
    setTemporaryPassword(profile.password || 'PM7@kL9#');
    setPasswordMode('manual');
    setIsActive(true);
    setErrorMsg('');

    if (type === 'Manager Admin') {
      setManagerSupervision(
        profile.supervisionBox || 'Telecallers Supervision (Head Office)'
      );
      setCollegeInput('');
    } else {
      const defaultCol = profile.college || '';
      if (defaultCol) {
        setCollegeOptions((prev) =>
          prev.includes(defaultCol) ? prev : [...prev, defaultCol]
        );
      }
      setCollegeInput(defaultCol);
    }

    setStepPage(type);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    const needsCollege = accountType !== 'Manager Admin';
    const finalCollege = collegeInput.trim();

    if (
      !fullName.trim() ||
      !email.trim() ||
      !mobileNumber.trim() ||
      (passwordMode === 'manual' && !temporaryPassword.trim()) ||
      (needsCollege && !finalCollege)
    ) {
      setErrorMsg('Please fill all mandatory fields!');
      return;
    }

    if (
      finalCollege &&
      !collegeOptions.some(
        (col) => col.toLowerCase() === finalCollege.toLowerCase()
      )
    ) {
      setCollegeOptions((prev) => [...prev, finalCollege]);
    }

    const assignedValue =
      accountType === 'Manager Admin'
        ? managerSupervision.trim() || 'Telecallers Supervision (Head Office)'
        : finalCollege;

    // Exact strict payload for backend createAdminSchema.mjs
    const apiPayload = {
      fullName: fullName.trim(),
      mobileNumber: mobileNumber.trim(),
      mobileCountry: 'IN',
      role: ROLE_API_MAP[accountType],
      passwordMode,
      ...(passwordMode === 'manual' ? { password: temporaryPassword.trim() } : {}),
    };

    setIsSubmitting(true);
    try {
      const res = await superAdminApi.createAdmin(apiPayload);
      const created = res?.admin || res;

      const newAccount = {
        id: created?.id || `ADM-${Math.floor(1000 + Math.random() * 9000)}`,
        name: created?.fullName || fullName.trim(),
        mobile: created?.mobileNumber || mobileNumber.trim(),
        email: email.trim(),
        temporaryPassword:
          created?.temporaryPassword || temporaryPassword.trim(),
        type: accountType,
        assigned: assignedValue,
        status: isActive ? 'Active' : 'Inactive',
        created:
          new Date().toLocaleDateString('en-GB', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
          }) + ', 11:30 AM',
        lastLogin: 'Never logged in',
        permissions,
      };

      if (onAccountCreated) {
        onAccountCreated(newAccount);
      }
    } catch (err) {
      setErrorMsg(err?.message || 'Failed to create admin account.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const otherAdminTypes = ADMIN_TYPES.filter((t) => t !== accountType);

  return (
    <div className="caap-wrapper">
      <div className="dashboard-header-box">
        <h1 className="aa-title">
          {stepPage === 'selector'
            ? 'Create Admin Account'
            : `Create ${stepPage} Account`}
        </h1>
        <p className="aa-breadcrumb">
          Admizan Panel / Super Admin / Admin Accounts /{' '}
          {stepPage === 'selector' ? 'Select Account Type' : stepPage}
        </p>
      </div>

      {/* STEP 1: CHOOSE ACCOUNT TYPE */}
      {stepPage === 'selector' && (
        <div className="ca-card">
          <div className="ca-header">
            <div className="ca-icon-box">
              <svg
                width="22"
                height="22"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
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

          <div
            className="ca-split-selector"
            style={{
              gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
            }}
          >
            <div
              onClick={() => handleOpenRolePage('Manager Admin')}
              className="ca-split-card manager"
            >
              <div
                className="ca-split-badge manager"
                style={{ backgroundColor: '#ccfbf1', color: '#0f766e' }}
              >
                MA
              </div>
              <h3 className="ca-split-title">Manager Admin</h3>
              <p className="ca-split-desc">
                Telecallers supervision and lead routing to College or Consultation Admins.
              </p>
              <span
                className="ca-split-cta manager"
                style={{ color: '#0f766e' }}
              >
                Fill Manager Admin Form →
              </span>
            </div>

            <div
              onClick={() => handleOpenRolePage('College Admin')}
              className="ca-split-card college"
            >
              <div className="ca-split-badge college">CA</div>
              <h3 className="ca-split-title">College Admin</h3>
              <p className="ca-split-desc">
                Manage college admissions, course quota, and student applications.
              </p>
              <span className="ca-split-cta college">
                Fill College Admin Form →
              </span>
            </div>

            <div
              onClick={() => handleOpenRolePage('Consultation Admin')}
              className="ca-split-card consult"
            >
              <div className="ca-split-badge consult">CN</div>
              <h3 className="ca-split-title">Consultation Admin</h3>
              <p className="ca-split-desc">
                Manage college mapping, counselling guidance, and student leads.
              </p>
              <span className="ca-split-cta consult">
                Fill Consultation Admin Form →
              </span>
            </div>
          </div>
        </div>
      )}

      {/* STEP 2: ROLE FORM */}
      {stepPage !== 'selector' && (
        <div className="ca-card">
          <div className="ca-header ca-header-split">
            <div className="ca-header-left">
              <div className="ca-icon-box">
                <svg
                  width="22"
                  height="22"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                  <circle cx="9" cy="7" r="4" />
                  <line x1="19" y1="8" x2="19" y2="14" />
                  <line x1="22" y1="11" x2="16" y2="11" />
                </svg>
              </div>
              <div>
                <h2 className="ca-section-title">
                  {accountType} — Account Details
                </h2>
                <p className="ca-section-sub">
                  {accountType === 'Manager Admin'
                    ? 'Dedicated form for creating a Manager Admin login account.'
                    : accountType === 'College Admin'
                    ? 'Dedicated form for creating a College Admin login account.'
                    : 'Dedicated form for creating a Consultation Admin login account.'}
                </p>
              </div>
            </div>

            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              {otherAdminTypes.map((targetType) => (
                <button
                  key={targetType}
                  type="button"
                  onClick={() => handleOpenRolePage(targetType)}
                  className="ca-switch-role-btn"
                >
                  Switch to {targetType}
                </button>
              ))}
            </div>
          </div>

          {errorMsg && (
            <div
              style={{
                padding: '10px 14px',
                marginBottom: '14px',
                borderRadius: '10px',
                backgroundColor: '#fef2f2',
                border: '1px solid #fecaca',
                color: '#b91c1c',
                fontSize: '13px',
                fontWeight: 600,
              }}
            >
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleSubmit} className="caap-form">
            {accountType === 'Manager Admin' && (
              <div className="ca-role-box college">
                <p className="ca-role-box-title">Manager Supervision Box</p>
                <div>
                  <label className="ca-label">Supervision Desk *</label>
                  <input
                    type="text"
                    value={managerSupervision}
                    onChange={(e) => setManagerSupervision(e.target.value)}
                    className="ca-input"
                    required
                  />
                </div>
              </div>
            )}

            {(accountType === 'College Admin' ||
              accountType === 'Consultation Admin') && (
              <div
                className={`ca-role-box ${
                  accountType === 'College Admin' ? 'college' : 'consult'
                }`}
              >
                <p className="ca-role-box-title">
                  {accountType === 'College Admin'
                    ? 'College Selection Box'
                    : 'Consultation College Box'}
                </p>

                <div>
                  <label className="ca-label">Select or Type College *</label>
                  <input
                    type="text"
                    list="admizan-college-suggestions"
                    value={collegeInput}
                    onChange={(e) => setCollegeInput(e.target.value)}
                    placeholder="Select a college or type college name"
                    required
                    className="ca-input"
                  />
                  <datalist id="admizan-college-suggestions">
                    {collegeOptions.map((col) => (
                      <option key={col} value={col} />
                    ))}
                  </datalist>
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
                <label className="ca-label">Mobile Number *</label>
                <input
                  type="tel"
                  value={mobileNumber}
                  onChange={(e) => setMobileNumber(e.target.value)}
                  placeholder="Enter 10-digit mobile number"
                  required
                  className="ca-input"
                />
              </div>
              <div>
                <label className="ca-label">Temporary Password *</label>
                <div className="caap-pass-wrap">
                  <input
                    type="text"
                    value={temporaryPassword}
                    onChange={(e) => {
                      setTemporaryPassword(e.target.value);
                      setPasswordMode('manual');
                    }}
                    required={passwordMode === 'manual'}
                    className="ca-input caap-pass-input"
                  />
                  <button
                    type="button"
                    onClick={generateNewPassword}
                    title="Generate new temporary password"
                    className="caap-pass-refresh-btn"
                  >
                    <svg
                      width="17"
                      height="17"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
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
                    <div
                      className={`caap-toggle-knob ${isActive ? 'active' : ''}`}
                    />
                  </button>
                  <span className="caap-status-text">
                    {isActive ? 'Active' : 'Inactive'}
                  </span>
                </div>
              </div>
            </div>

            <div className="caap-footer">
              <button
                type="button"
                onClick={() => setStepPage('selector')}
                className="caap-cancel-btn"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="caap-submit-btn"
                disabled={isSubmitting}
              >
                {isSubmitting ? 'Creating...' : 'Create Account'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Bottom Right Full Blue Box Back Button */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'flex-end',
          marginTop: '6px',
        }}
      >
        <button
          type="button"
          onClick={() =>
            stepPage === 'selector' ? onBack && onBack() : setStepPage('selector')
          }
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            padding: '10px 18px',
            backgroundColor: '#2563eb',
            color: '#ffffff',
            border: '1px solid #1d4ed8',
            borderRadius: '10px',
            fontSize: '13.5px',
            fontWeight: 700,
            cursor: 'pointer',
            boxShadow: '0 4px 12px rgba(37, 99, 235, 0.25)',
          }}
        >
          <svg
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
            {stepPage === 'selector'
              ? 'Back to Admin Accounts'
              : 'Back to Account Type'}
          </span>
        </button>
      </div>
    </div>
  );
}