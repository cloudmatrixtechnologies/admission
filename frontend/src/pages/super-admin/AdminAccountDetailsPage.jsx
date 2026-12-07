import React from 'react';
import './AdminAccountDetails.css';

// Dummy fallback record (used when opened without a selected record)
export const DUMMY_SELECTED_ADMIN = {
  id: 'ADM-9189',
  name: 'prabu',
  username: 'arul kumar',
  email: 'vijay936311@gmail.com',
  type: 'College Admin',
  assigned: 'ABC Engineering College',
  status: 'Active',
  created: '27 Nov 2026, 11:30 AM',
  lastLogin: 'Never logged in',
  permissions: {
    viewLeads: true,
    manageCollegeDetails: true,
    manageApplications: true,
    accessReports: true,
    updateStatus: true,
    manageOtherAdmins: false,
  },
};

export default function AdminAccountDetailsPage({ account, onBack, onEdit }) {
  const data = account || DUMMY_SELECTED_ADMIN;

  const getInitials = (name) => {
    if (!name) return 'AD';
    const parts = name.trim().split(/\s+/);
    if (parts.length === 1) return parts[0].slice(0, 1).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  };

  const isActive = (data.status || 'Active') === 'Active';
  const canManageOtherAdmins = Boolean(data.permissions?.manageOtherAdmins);

  return (
    <div className="aad-container">
      {/* Top Header */}
      <div className="aad-top-row">
        <div>
          <button type="button" onClick={onBack} className="aad-back-btn">
            <svg
              className="aad-back-arrow"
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
            <span>Back to Admin Accounts</span>
          </button>

          <h1 className="aad-title">Admin Account Details</h1>
          <p className="aad-breadcrumb">
            Admission Panel / Super Admin / Admin Accounts / Admin Details
          </p>
        </div>

        <button type="button" onClick={() => onEdit && onEdit(data)} className="aad-edit-btn">
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M12 20h9" />
            <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
          </svg>
          <span>Edit Account</span>
        </button>
      </div>

      {/* Profile Overview Card */}
      <div className="aad-card aad-profile-card">
        <div className="aad-profile-left">
          <div className="aad-avatar">{getInitials(data.name)}</div>
          <div>
            <h2 className="aad-profile-name">{data.name}</h2>
            <p className="aad-profile-meta">
              {data.type} <span className="aad-meta-sep">•</span>{' '}
              {data.id || 'ADM-9189'}
            </p>
          </div>
        </div>

        <div className="aad-profile-right">
          <span className={`aad-status-badge ${isActive ? 'active' : 'inactive'}`}>
            {data.status || 'Active'}
          </span>
          <p className="aad-created-sub">
            Created on: {data.created || '27 Nov 2026, 11:30 AM'}
          </p>
        </div>
      </div>

      {/* Account Information Card */}
      <div className="aad-card">
        <div className="aad-section-head">
          <span className="aad-section-icon">
            <svg
              width="19"
              height="19"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
              <circle cx="12" cy="7" r="4" />
            </svg>
          </span>
          <h3 className="aad-section-title">Account Information</h3>
        </div>

        <div className="aad-info-grid">
          <div>
            <p className="aad-field-lbl">Full Name</p>
            <p className="aad-field-val">{data.name}</p>
          </div>
          <div>
            <p className="aad-field-lbl">Username</p>
            <p className="aad-field-val aad-mono-val">{data.username}</p>
          </div>
          <div>
            <p className="aad-field-lbl">Account Type</p>
            <span className="aad-type-pill">{data.type}</span>
          </div>

          <div>
            <p className="aad-field-lbl">Email ID</p>
            <p className="aad-field-val">{data.email}</p>
          </div>
          <div>
            <p className="aad-field-lbl">Created On</p>
            <p className="aad-field-val">{data.created || '27 Nov 2026, 11:30 AM'}</p>
          </div>
          <div>
            <p className="aad-field-lbl">Last Login</p>
            <p className="aad-field-val">{data.lastLogin || 'Never logged in'}</p>
          </div>

          <div className="aad-span-full">
            <p className="aad-field-lbl">Assigned College</p>
            <p className="aad-field-val">{data.assigned}</p>
          </div>
        </div>
      </div>

      {/* Permissions Card */}
      <div className="aad-card">
        <div className="aad-section-head">
          <span className="aad-section-icon">
            <svg
              width="19"
              height="19"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
              <path d="M7 11V7a5 5 0 0 1 10 0v4" />
            </svg>
          </span>
          <h3 className="aad-section-title">Permissions</h3>
        </div>

        <div className="aad-perms-grid">
          <label className="aad-perm-item">
            <input
              type="checkbox"
              checked={data.permissions?.viewLeads ?? true}
              readOnly
              className="aad-perm-checkbox"
            />
            <span>View Leads</span>
          </label>

          <label className="aad-perm-item">
            <input
              type="checkbox"
              checked={data.permissions?.manageCollegeDetails ?? true}
              readOnly
              className="aad-perm-checkbox"
            />
            <span>Manage College Details</span>
          </label>

          <label className="aad-perm-item">
            <input
              type="checkbox"
              checked={data.permissions?.manageApplications ?? true}
              readOnly
              className="aad-perm-checkbox"
            />
            <span>Manage Applications</span>
          </label>

          <label className="aad-perm-item">
            <input
              type="checkbox"
              checked={data.permissions?.accessReports ?? true}
              readOnly
              className="aad-perm-checkbox"
            />
            <span>Access Reports</span>
          </label>

          <label className="aad-perm-item">
            <input
              type="checkbox"
              checked={data.permissions?.updateStatus ?? true}
              readOnly
              className="aad-perm-checkbox"
            />
            <span>Update Application Status</span>
          </label>

          <label
            className={`aad-perm-item ${
              canManageOtherAdmins ? '' : 'aad-perm-disabled'
            }`}
          >
            <input
              type="checkbox"
              checked={canManageOtherAdmins}
              readOnly
              className="aad-perm-checkbox"
            />
            <span>Manage Other Admins</span>
          </label>
        </div>
      </div>

      {/* Account Status Footer Card */}
      <div className="aad-card aad-status-footer">
        <div className="aad-status-left">
          <span className="aad-section-icon">
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
              <polyline points="9 12 11 14 15 10" />
            </svg>
          </span>
          <div>
            <h4 className="aad-footer-title">Account Status</h4>
            <p className="aad-footer-desc">
              This admin can sign in to the assigned college portal and manage the allotted
              features.
            </p>
          </div>
        </div>

        <span className={`aad-status-badge ${isActive ? 'active' : 'inactive'}`}>
          {data.status || 'Active'}
        </span>
      </div>
    </div>
  );
}