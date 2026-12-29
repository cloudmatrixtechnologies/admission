import React, { useState, useEffect, useCallback } from 'react';
import './CreateTelecaller.css';
import { managerAdminApi } from '../../services/managerAdminApi';

const DEFAULT_PERMISSIONS = {
  viewAssignedLeads: true,
  viewStudentDetails: true,
  updateCallOutcomes: true,
  scheduleFollowups: true,
  addCallNotes: true,
  downloadReports: false,
};

const PERMISSION_ITEMS = [
  { key: 'viewAssignedLeads', label: 'View Assigned Leads' },
  { key: 'viewStudentDetails', label: 'View Student Details (Assigned)' },
  { key: 'updateCallOutcomes', label: 'Update Call Outcomes' },
  { key: 'scheduleFollowups', label: 'Schedule Follow-ups' },
  { key: 'addCallNotes', label: 'Add Call Notes' },
  { key: 'downloadReports', label: 'Download Reports' },
];

function normalizeTelecaller(tc, idx = 0) {
  return {
    sNo: tc.sNo || tc._id || tc.id || idx + 1,
    rawId: tc._id || tc.id,
    name: tc.fullName || tc.name || 'Telecaller',
    email: tc.email || '-',
    mobile: tc.mobileNumber || tc.mobile || tc.phone || '-',
    username: tc.username || tc.email || '-',
    status:
      tc.status === 'active' || tc.status === 'Active' || tc.isActive === true
        ? 'Active'
        : tc.status === 'inactive' ||
          tc.status === 'Inactive' ||
          tc.isActive === false
        ? 'Inactive'
        : tc.status || 'Active',
    permissions: tc.permissions || DEFAULT_PERMISSIONS,
    date: tc.createdAt
      ? new Date(tc.createdAt).toLocaleDateString('en-GB', {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
        })
      : tc.date || '-',
  };
}

export default function CreateTelecallerPage({ onAccountCreated }) {
  const [editingTarget, setEditingTarget] = useState(null);
  const [fullDetailsAccount, setFullDetailsAccount] = useState(null);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [mobile, setMobile] = useState('');
  const [username, setUsername] = useState('');
  const [passwordMode, setPasswordMode] = useState('auto');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [status, setStatus] = useState('Active');
  const [permissions, setPermissions] = useState(DEFAULT_PERMISSIONS);

  const [telecallers, setTelecallers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('All Status');
  const [submitting, setSubmitting] = useState(false);

  const loadTelecallers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await managerAdminApi.getTelecallers();
      const list = Array.isArray(res) ? res : res?.telecallers || res?.data || [];
      setTelecallers(list.map((tc, idx) => normalizeTelecaller(tc, idx)));
    } catch {
      setTelecallers([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadTelecallers();
  }, [loadTelecallers]);

  const getInitials = (name) => {
    if (!name) return 'TC';
    const parts = name.trim().split(/\s+/);
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  };

  const handleClear = () => {
    setEditingTarget(null);
    setFullName('');
    setEmail('');
    setMobile('');
    setUsername('');
    setPasswordMode('auto');
    setPassword('');
    setConfirmPassword('');
    setStatus('Active');
    setPermissions(DEFAULT_PERMISSIONS);
  };

  const handleViewFullDetails = (account) => {
    setFullDetailsAccount({
      ...account,
      permissions: {
        ...DEFAULT_PERMISSIONS,
        ...(account.permissions || {}),
      },
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleEditClick = (account) => {
    if (editingTarget && editingTarget.sNo === account.sNo) {
      handleClear();
      return;
    }

    setFullDetailsAccount(null);
    setEditingTarget({
      sNo: account.sNo,
      username: account.username,
      rawId: account.rawId,
    });
    setFullName(account.name || '');
    setEmail(account.email !== '-' ? account.email : '');
    setMobile(account.mobile !== '-' ? account.mobile : '');
    setUsername(account.username !== '-' ? account.username : '');
    setPasswordMode('manual');
    setPassword('');
    setConfirmPassword('');
    setStatus(account.status || 'Active');
    setPermissions({
      ...DEFAULT_PERMISSIONS,
      ...(account.permissions || {}),
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!fullName.trim() || !mobile.trim()) {
      alert('Please fill in Full Name and Mobile Number!');
      return;
    }

    if (!editingTarget && passwordMode === 'manual') {
      if (!password) {
        alert('Please create a temporary password!');
        return;
      }
      if (password !== confirmPassword) {
        alert('Passwords do not match!');
        return;
      }
    }

    if (editingTarget) {
      setTelecallers((prev) =>
        prev.map((item) =>
          item.sNo === editingTarget.sNo
            ? {
                ...item,
                name: fullName.trim(),
                email: email.trim() || '-',
                mobile: mobile.trim(),
                username: username.trim() || '-',
                status,
                permissions,
              }
            : item
        )
      );
      alert(`Updated "${fullName.trim()}" successfully!`);
      handleClear();
      return;
    }

    setSubmitting(true);
    try {
      const submittedName = fullName.trim();
      const submittedEmail = email.trim();
      const submittedMobile = mobile.trim();
      const submittedUsername = username.trim();

      const res = await managerAdminApi.createTelecaller({
        fullName: submittedName,
        mobileNumber: submittedMobile,
        mobileCountry: 'IN',
        passwordMode,
        password: passwordMode === 'manual' ? password : undefined,
      });

      const created = res?.telecaller || res?.user || res?.data || res;
      if (created?.temporaryPassword) {
        console.log('Temporary Password:', created.temporaryPassword);
      }

      const newAccount = normalizeTelecaller(
        {
          ...(typeof created === 'object' ? created : {}),
          fullName: created?.fullName || submittedName,
          mobileNumber: created?.mobileNumber || submittedMobile,
          email: submittedEmail || created?.email || '-',
          username: submittedUsername || created?.username || '-',
          permissions,
        },
        0
      );
      newAccount.sNo = newAccount.rawId || Date.now();
      newAccount.date =
        newAccount.date !== '-'
          ? newAccount.date
          : new Date().toLocaleDateString('en-GB', {
              day: '2-digit',
              month: 'short',
              year: 'numeric',
            });

      // Add immediately so the newly created account always appears in the table
      setTelecallers((prev) => {
        const exists = prev.some(
          (item) =>
            (newAccount.rawId && item.rawId === newAccount.rawId) ||
            (newAccount.mobile !== '-' && item.mobile === newAccount.mobile)
        );
        return exists ? prev : [newAccount, ...prev];
      });

      // Sync with DB only if a non-empty list is returned
      try {
        const listRes = await managerAdminApi.getTelecallers();
        const list = Array.isArray(listRes)
          ? listRes
          : listRes?.telecallers || listRes?.data || [];
        if (list.length > 0) {
          setTelecallers(list.map((tc, idx) => normalizeTelecaller(tc, idx)));
        }
      } catch {
        // Keep the newly added row visible if refresh fails
      }

      handleClear();
      setSubmitting(false);

      if (typeof onAccountCreated === 'function') {
        onAccountCreated(newAccount);
      } else if (created?.temporaryPassword) {
        alert(
          `Telecaller "${submittedName}" created successfully!\n\nTemporary Password: ${created.temporaryPassword}`
        );
      } else {
        alert(`Telecaller account "${submittedName}" created successfully!`);
      }
    } catch (err) {
      setSubmitting(false);
      alert(err?.message || 'Failed to create telecaller account.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = (sNo) => {
    if (window.confirm('Are you sure you want to delete this telecaller?')) {
      setTelecallers((prev) => prev.filter((item) => item.sNo !== sNo));
      if (editingTarget?.sNo === sNo) {
        handleClear();
      }
      if (fullDetailsAccount?.sNo === sNo) {
        setFullDetailsAccount(null);
      }
    }
  };

  const filteredTelecallers = telecallers.filter((item) => {
    const q = searchTerm.toLowerCase();
    const matchesSearch =
      !q ||
      item.name.toLowerCase().includes(q) ||
      item.email.toLowerCase().includes(q) ||
      item.username.toLowerCase().includes(q) ||
      item.mobile.includes(q);

    const matchesStatus =
      statusFilter === 'All Status' || item.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  if (fullDetailsAccount) {
    const isActive = (fullDetailsAccount.status || 'Active') === 'Active';

    return (
      <div className="ct-container">
        <div className="ct-detail-top">
          <div>
            <button
              type="button"
              onClick={() => setFullDetailsAccount(null)}
              className="ct-back-link-btn"
            >
              ← Back to Telecaller Accounts
            </button>
            <h1 className="ct-title">Telecaller Full Details</h1>
            <p className="ct-breadcrumb">
              Admission Panel / Manager Admin / Telecaller Accounts / {fullDetailsAccount.name}
            </p>
          </div>

          <button
            type="button"
            onClick={() => handleEditClick(fullDetailsAccount)}
            className="ct-btn-submit"
          >
            Edit Telecaller
          </button>
        </div>

        <div className="ct-card ct-detail-banner">
          <div className="ct-detail-profile">
            <div className="ct-detail-avatar">
              {getInitials(fullDetailsAccount.name)}
            </div>
            <div>
              <h2 className="ct-detail-name">{fullDetailsAccount.name}</h2>
              <p className="ct-detail-sub">
                Username: <span className="ct-td-mono">{fullDetailsAccount.username}</span> •
                Created: {fullDetailsAccount.date}
              </p>
            </div>
          </div>

          <span className={`ct-status-pill ${isActive ? 'active' : 'inactive'}`}>
            {fullDetailsAccount.status || 'Active'}
          </span>
        </div>

        <div className="ct-card">
          <h2 className="ct-section-title">Account Information</h2>
          <div className="ct-detail-grid">
            <div className="ct-detail-field">
              <span className="ct-detail-label">Full Name</span>
              <strong className="ct-detail-value">{fullDetailsAccount.name}</strong>
            </div>
            <div className="ct-detail-field">
              <span className="ct-detail-label">Email ID</span>
              <strong className="ct-detail-value">{fullDetailsAccount.email}</strong>
            </div>
            <div className="ct-detail-field">
              <span className="ct-detail-label">Mobile Number</span>
              <strong className="ct-detail-value ct-td-mono">
                {fullDetailsAccount.mobile}
              </strong>
            </div>
            <div className="ct-detail-field">
              <span className="ct-detail-label">Username</span>
              <strong className="ct-detail-value ct-td-mono">
                {fullDetailsAccount.username}
              </strong>
            </div>
            <div className="ct-detail-field">
              <span className="ct-detail-label">Account Status</span>
              <strong className="ct-detail-value">{fullDetailsAccount.status}</strong>
            </div>
            <div className="ct-detail-field">
              <span className="ct-detail-label">Created Date</span>
              <strong className="ct-detail-value">{fullDetailsAccount.date}</strong>
            </div>
          </div>
        </div>

        <div className="ct-card">
          <h2 className="ct-section-title">Access Permissions</h2>
          <div className="ct-detail-perms-grid">
            {PERMISSION_ITEMS.map((perm) => {
              const enabled = Boolean(fullDetailsAccount.permissions?.[perm.key]);
              return (
                <div
                  key={perm.key}
                  className={`ct-detail-perm-chip ${enabled ? 'enabled' : 'disabled'}`}
                >
                  <span>{enabled ? '✓' : '✕'}</span>
                  <span>{perm.label}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="ct-container">
      <div>
        <h1 className="ct-title">
          {editingTarget ? `Edit Telecaller — ${fullName}` : 'Create Telecaller Account'}
        </h1>
        <p className="ct-breadcrumb">
          Admission Panel / Manager Admin /{' '}
          {editingTarget ? 'Edit Telecaller Account' : 'Create Telecaller'}
        </p>
      </div>

      <form onSubmit={handleSubmit} className="ct-form-grid">
        {/* Left Card */}
        <div className="ct-card">
          <div>
            <h2 className="ct-section-title">
              <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="#0066ff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                <circle cx="9" cy="7" r="4" />
                <path d="M19 8v6m3-3h-6" />
              </svg>
              <span>Basic Details</span>
            </h2>

            <div className="ct-grid-3">
              <div className="ct-field-col">
                <label className="ct-label">Full Name *</label>
                <div className="ct-input-wrap">
                  <svg className="ct-input-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
                    <circle cx="12" cy="7" r="4" />
                  </svg>
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Enter telecaller full name"
                    className="ct-input"
                    required
                  />
                </div>
              </div>

              <div className="ct-field-col">
                <label className="ct-label">Email ID (Optional)</label>
                <div className="ct-input-wrap">
                  <svg className="ct-input-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <rect width="20" height="16" x="2" y="4" rx="2" />
                    <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
                  </svg>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="telecaller@company.com"
                    className="ct-input"
                  />
                </div>
              </div>

              <div className="ct-field-col">
                <label className="ct-label">Mobile Number *</label>
                <div className="ct-input-wrap">
                  <svg className="ct-input-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
                  </svg>
                  <input
                    type="tel"
                    maxLength={10}
                    value={mobile}
                    onChange={(e) => setMobile(e.target.value)}
                    placeholder="Enter mobile number"
                    className="ct-input"
                    required
                  />
                </div>
              </div>
            </div>

            <div className="ct-credentials-section">
              <h2 className="ct-section-title">
                <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="#0066ff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
                  <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                </svg>
                <span>Login Credentials</span>
              </h2>

              <div className="ct-status-radio-row" style={{ marginBottom: '12px' }}>
                <span>Password Mode</span>
                <label className="ct-radio-label">
                  <input
                    type="radio"
                    name="passwordModeRadio"
                    checked={passwordMode === 'auto'}
                    onChange={() => {
                      setPasswordMode('auto');
                      setPassword('');
                      setConfirmPassword('');
                    }}
                    className="ct-radio-input"
                  />
                  <span>Auto Generate</span>
                </label>
                <label className="ct-radio-label">
                  <input
                    type="radio"
                    name="passwordModeRadio"
                    checked={passwordMode === 'manual'}
                    onChange={() => setPasswordMode('manual')}
                    className="ct-radio-input"
                  />
                  <span>Manual</span>
                </label>
              </div>

              <div className="ct-grid-3">
                <div className="ct-field-col">
                  <label className="ct-label">Username (Optional)</label>
                  <div className="ct-input-wrap">
                    <svg className="ct-input-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
                      <circle cx="12" cy="7" r="4" />
                    </svg>
                    <input
                      type="text"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="Optional username"
                      className="ct-input"
                    />
                  </div>
                </div>

                {passwordMode === 'manual' && (
                  <>
                    <div className="ct-field-col">
                      <label className="ct-label">
                        Temporary Password {editingTarget ? '(Optional)' : '*'}
                      </label>
                      <div className="ct-input-wrap">
                        <svg className="ct-input-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
                          <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                        </svg>
                        <input
                          type={showPassword ? 'text' : 'password'}
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="Create temporary password"
                          className="ct-input ct-input-password"
                          required={!editingTarget && passwordMode === 'manual'}
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="ct-toggle-eye"
                        >
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
                            <circle cx="12" cy="12" r="3" />
                          </svg>
                        </button>
                      </div>
                    </div>

                    <div className="ct-field-col">
                      <label className="ct-label">
                        Confirm Password {editingTarget ? '(Optional)' : '*'}
                      </label>
                      <div className="ct-input-wrap">
                        <svg className="ct-input-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
                          <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                        </svg>
                        <input
                          type={showConfirmPassword ? 'text' : 'password'}
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          placeholder="Re-enter password"
                          className="ct-input ct-input-password"
                          required={!editingTarget && passwordMode === 'manual'}
                        />
                        <button
                          type="button"
                          onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                          className="ct-toggle-eye"
                        >
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
                            <circle cx="12" cy="12" r="3" />
                          </svg>
                        </button>
                      </div>
                    </div>
                  </>
                )}
              </div>

              <div className="ct-status-radio-row">
                <span>Account Status</span>
                <label className="ct-radio-label">
                  <input
                    type="radio"
                    name="statusRadio"
                    checked={status === 'Active'}
                    onChange={() => setStatus('Active')}
                    className="ct-radio-input"
                  />
                  <span>Active</span>
                </label>
                <label className="ct-radio-label">
                  <input
                    type="radio"
                    name="statusRadio"
                    checked={status === 'Inactive'}
                    onChange={() => setStatus('Inactive')}
                    className="ct-radio-input"
                  />
                  <span>Inactive</span>
                </label>
              </div>
            </div>
          </div>
        </div>

        {/* Right Card */}
        <div className="ct-card">
          <div>
            <h2 className="ct-section-title">
              <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="#0066ff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="3" />
                <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
              </svg>
              <span>Access Permissions</span>
            </h2>

            <div className="ct-perm-notice">
              Select the permissions for this telecaller account.
            </div>

            <div className="ct-perm-list">
              {PERMISSION_ITEMS.map((perm) => (
                <label key={perm.key} className="ct-perm-item">
                  <input
                    type="checkbox"
                    checked={Boolean(permissions[perm.key])}
                    onChange={(e) =>
                      setPermissions({ ...permissions, [perm.key]: e.target.checked })
                    }
                  />
                  <span>{perm.label}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="ct-actions-row">
            <button type="button" onClick={handleClear} className="ct-btn-clear">
              {editingTarget ? 'Cancel Edit' : 'Clear Form'}
            </button>
            <button type="submit" disabled={submitting} className="ct-btn-submit">
              {submitting
                ? 'Saving...'
                : editingTarget
                ? 'Save Changes'
                : 'Create Account'}
            </button>
          </div>
        </div>
      </form>

      {/* Bottom Table */}
      <div className="ct-table-card">
        <div className="ct-table-header">
          <div className="ct-table-title">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#0066ff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
              <circle cx="9" cy="7" r="4" />
              <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
              <path d="M16 3.13a4 4 0 0 1 0 7.75" />
            </svg>
            <span>Telecaller Accounts</span>
          </div>

          <div className="ct-table-filters">
            <div className="ct-table-search">
              <svg className="ct-input-icon" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="11" cy="11" r="8" />
                <path d="m21 21-4.3-4.3" />
              </svg>
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search by name, email or username..."
                className="ct-table-search-input"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="ct-table-select"
            >
              <option value="All Status">All Status</option>
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
            </select>
          </div>
        </div>

        <div className="ct-table-scroll">
          <table className="ct-table">
            <thead>
              <tr>
                <th className="ct-th-first">S.No</th>
                <th>Name</th>
                <th>Email ID</th>
                <th>Mobile Number</th>
                <th>Username</th>
                <th>Status</th>
                <th>Created Date</th>
                <th className="ct-th-last">Action</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="8" className="ct-empty-cell">
                    Loading telecallers...
                  </td>
                </tr>
              ) : filteredTelecallers.length > 0 ? (
                filteredTelecallers.map((a, index) => {
                  const isRowEditing = editingTarget?.sNo === a.sNo;
                  return (
                    <tr
                      key={a.sNo || a.username || index}
                      className={`ct-tr ${isRowEditing ? 'editing-row' : ''}`}
                    >
                      <td className="ct-td ct-td-first ct-td-sno">{index + 1}</td>
                      <td className="ct-td ct-td-name">{a.name}</td>
                      <td className="ct-td ct-td-muted">{a.email}</td>
                      <td className="ct-td ct-td-mono">{a.mobile}</td>
                      <td className="ct-td ct-td-mono ct-td-muted">{a.username}</td>
                      <td className="ct-td">
                        <span
                          className={`ct-status-pill ${
                            a.status === 'Active' ? 'active' : 'inactive'
                          }`}
                        >
                          {a.status}
                        </span>
                      </td>
                      <td className="ct-td ct-td-muted">{a.date}</td>
                      <td className="ct-td ct-td-last">
                        <div className="ct-row-actions">
                          <button
                            type="button"
                            title="View Full Details"
                            onClick={() => handleViewFullDetails(a)}
                            className="ct-icon-action blue"
                          >
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                              <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
                              <circle cx="12" cy="12" r="3" />
                            </svg>
                          </button>
                          <button
                            type="button"
                            title={isRowEditing ? 'Cancel Editing' : 'Edit Telecaller'}
                            onClick={() => handleEditClick(a)}
                            className={`ct-icon-action edit-btn ${isRowEditing ? 'active' : 'blue'}`}
                          >
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                              <path d="M12 20h9" />
                              <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
                            </svg>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(a.sNo)}
                            title="Delete Telecaller"
                            className="ct-icon-action red"
                          >
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                              <polyline points="3 6 5 6 21 6" />
                              <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                            </svg>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan="8" className="ct-empty-cell">
                    No telecaller accounts found in the database yet.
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