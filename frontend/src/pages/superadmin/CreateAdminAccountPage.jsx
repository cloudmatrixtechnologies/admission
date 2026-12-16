import React, { useState } from 'react';
import './CreateAdminAccountPage.css';

const ADMIN_TYPES = ['Manager Admin', 'College Admin', 'Consultation Admin'];

const INITIAL_COLLEGES = [
  'ABC Engineering College',
  'LMN Engineering College',
  'AVS Engineering College',
];

const QUICK_FILL_PROFILES = {
  'Manager Admin': [
    {
      key: 'gopal',
      fullName: 'Gopal',
      email: 'gopal.manager@admizan.com',
      mobile: '9876543211',
      password: 'Gopal@123',
      supervisionBox: 'Telecallers Supervision (Head Office)',
    },
  ],
  'College Admin': [
    {
      key: 'prakash',
      fullName: 'Prakash',
      email: 'prakash.college@admizan.com',
      mobile: '9876543213',
      password: 'Prakash@123',
      college: 'AVS Engineering College',
    },
    {
      key: 'senthil',
      fullName: 'Senthil',
      email: 'senthil.college@admizan.com',
      mobile: '9876543215',
      password: 'Senthil@123',
      college: 'ABC Engineering College',
    },
  ],
  'Consultation Admin': [
    {
      key: 'rajendran',
      fullName: 'Rajendran',
      email: 'rajendran.consult@admizan.com',
      mobile: '9876543214',
      password: 'Rajendran@123',
      college: 'ABC Engineering College',
    },
  ],
};

export default function CreateAdminAccountPage({ onBack, onAccountCreated }) {
  // 'selector' | 'Manager Admin' | 'College Admin' | 'Consultation Admin'
  const [stepPage, setStepPage] = useState('selector');
  const [accountType, setAccountType] = useState('Manager Admin');
  const [selectedQuickKey, setSelectedQuickKey] = useState('');

  const [fullName, setFullName] = useState('');
  const [mobileNumber, setMobileNumber] = useState('');
  const [email, setEmail] = useState('');
  const [temporaryPassword, setTemporaryPassword] = useState('PM7@kL9#');
  const [isActive, setIsActive] = useState(true);

  // Manager Admin supervision box
  const [managerSupervision, setManagerSupervision] = useState(
    'Telecallers Supervision (Head Office)'
  );

  // Select or type college for College Admin & Consultation Admin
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
  };

  const applyQuickFill = (profile) => {
    if (!profile) return;
    setSelectedQuickKey(profile.key);
    setFullName(profile.fullName);
    setEmail(profile.email);
    setMobileNumber(profile.mobile);
    setTemporaryPassword(profile.password);
    setIsActive(true);

    if (profile.supervisionBox) {
      setManagerSupervision(profile.supervisionBox);
    }
    if (profile.college) {
      setCollegeOptions((prev) =>
        prev.includes(profile.college) ? prev : [...prev, profile.college]
      );
      setCollegeInput(profile.college);
    }
  };

  const handleOpenRolePage = (type) => {
    setAccountType(type);
    setSelectedQuickKey('');
    setFullName('');
    setEmail('');
    setMobileNumber('');
    setCollegeInput('');
    if (type === 'Manager Admin') {
      setManagerSupervision('Telecallers Supervision (Head Office)');
    }
    generateNewPassword();
    setStepPage(type);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const needsCollege = accountType !== 'Manager Admin';
    const finalCollege = collegeInput.trim();

    if (
      !fullName.trim() ||
      !email.trim() ||
      !mobileNumber.trim() ||
      !temporaryPassword.trim() ||
      (needsCollege && !finalCollege)
    ) {
      alert('Please fill all mandatory fields!');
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

    const newAccount = {
      id: `ADM-${Math.floor(1000 + Math.random() * 9000)}`,
      name: fullName.trim(),
      mobile: mobileNumber.trim(),
      email: email.trim(),
      temporaryPassword: temporaryPassword.trim(),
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
      permissions: permissions,
    };

    if (onAccountCreated) {
      onAccountCreated(newAccount);
    }
  };

  const otherAdminTypes = ADMIN_TYPES.filter((t) => t !== accountType);
  const currentQuickProfiles = QUICK_FILL_PROFILES[accountType] || [];

  return (
    <div className="caap-wrapper">
      <div className='dashboard-header-box'>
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

          {/* Quick Fill Bar */}
          {currentQuickProfiles.length > 0 && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '8px',
                padding: '10px 14px',
                marginBottom: '18px',
                borderRadius: '12px',
                backgroundColor: '#f8fafc',
                border: '1px solid #e2e8f0',
              }}
            >
              <span
                style={{
                  fontSize: '12px',
                  fontWeight: 700,
                  color: '#475569',
                  marginRight: '4px',
                }}
              >
                Quick Fill:
              </span>
              {currentQuickProfiles.map((profile) => {
                const isSelected = selectedQuickKey === profile.key;
                return (
                  <button
                    key={profile.key}
                    type="button"
                    onClick={() => applyQuickFill(profile)}
                    style={{
                      padding: '6px 14px',
                      borderRadius: '999px',
                      border: isSelected
                        ? '1px solid #2563eb'
                        : '1px solid #cbd5e1',
                      backgroundColor: isSelected ? '#eff6ff' : '#ffffff',
                      color: isSelected ? '#1d4ed8' : '#334155',
                      fontSize: '12.5px',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    {profile.fullName} ({profile.mobile})
                  </button>
                );
              })}
            </div>
          )}

          <form onSubmit={handleSubmit} className="caap-form">
            {/* Manager Admin: Telecallers Supervision (Head Office) Box */}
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

            {/* College Admin & Consultation Admin: Select or Type College in One Box */}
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
                    onChange={(e) => setTemporaryPassword(e.target.value)}
                    required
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