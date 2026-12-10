import React, { useEffect, useState } from 'react';
import './AdminAccounts.css';
import './CreateAdminAccountPage.css';
import AdminAccountDetailsPage, { DUMMY_SELECTED_ADMIN } from './AdminAccountDetailsPage';

// Toggle this to false when real backend API is ready
const USE_DUMMY_API = true;

export const DUMMY_ADMIN_ACCOUNTS = [
  {
    id: 'ADM-7457',
    name: 'dhanush',
    username: 'kumar',
    email: 'dhanush.kumar@abceng.edu.in',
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
  },
  {
    id: 'ADM-2890',
    name: 'prabu',
    username: 'arul',
    email: 'vijay936311@gmail.com',
    type: 'Consultation Admin',
    assigned: 'XYZ Educational Consultancy',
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
  },
  {
    id: 'ADM-9189',
    name: 'Ramesh Kumar',
    username: 'ramesh_col',
    email: 'ramesh@abcollege.edu.in',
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
  },
];

async function fetchAdminAccountsFromApi() {
  const response = await fetch('/api/super-admin/admin-accounts');
  if (!response.ok) {
    throw new Error('Failed to fetch admin accounts');
  }
  const result = await response.json();
  return Array.isArray(result) ? result : result.data || [];
}

export default function AdminAccountsPage({
  accountsList,
  onUpdateAccount,
  onDeleteAccount,
  setActivePage,
  onViewDetails,
}) {
  const [localAccounts, setLocalAccounts] = useState(
    USE_DUMMY_API ? DUMMY_ADMIN_ACCOUNTS : []
  );
  const [loading, setLoading] = useState(!USE_DUMMY_API && !Array.isArray(accountsList));
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [viewingAccount, setViewingAccount] = useState(null);
  const [editingAccount, setEditingAccount] = useState(null);
  const [deletingAccount, setDeletingAccount] = useState(null);

  useEffect(() => {
    if (Array.isArray(accountsList)) {
      setLocalAccounts(accountsList);
      setLoading(false);
      return;
    }

    if (USE_DUMMY_API) {
      setLocalAccounts(DUMMY_ADMIN_ACCOUNTS);
      setLoading(false);
      return;
    }

    let active = true;
    setLoading(true);
    fetchAdminAccountsFromApi()
      .then((list) => {
        if (active) setLocalAccounts(list);
      })
      .catch(() => {
        if (active) setLocalAccounts([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [accountsList]);

  const handleOpenDetails = (acc) => {
    if (onViewDetails) {
      onViewDetails(acc);
    } else {
      setViewingAccount(acc);
    }
  };

  const handleStartEdit = (acc) => {
    setEditingAccount({ ...acc });
  };

  const handleSaveEdit = (e) => {
    e.preventDefault();
    if (!editingAccount) return;

    setLocalAccounts((prev) =>
      prev.map((item) =>
        (item.id || item.username) === (editingAccount.id || editingAccount.username)
          ? { ...item, ...editingAccount }
          : item
      )
    );

    if (onUpdateAccount) {
      onUpdateAccount(editingAccount);
    }

    if (
      viewingAccount &&
      (viewingAccount.id || viewingAccount.username) ===
        (editingAccount.id || editingAccount.username)
    ) {
      setViewingAccount(editingAccount);
    }

    setEditingAccount(null);
  };

  const handleConfirmDelete = () => {
    if (!deletingAccount) return;
    const targetKey = deletingAccount.id || deletingAccount.username;

    setLocalAccounts((prev) =>
      prev.filter((item) => (item.id || item.username) !== targetKey)
    );

    if (onDeleteAccount) {
      onDeleteAccount(deletingAccount);
    }

    if (
      viewingAccount &&
      (viewingAccount.id || viewingAccount.username) === targetKey
    ) {
      setViewingAccount(null);
    }

    setDeletingAccount(null);
  };

  if (viewingAccount) {
    return (
      <AdminAccountDetailsPage
        account={viewingAccount}
        onBack={() => setViewingAccount(null)}
        onEdit={() => handleStartEdit(viewingAccount)}
      />
    );
  }

  const filteredAccounts = localAccounts.filter((item) => {
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      (item.name || '').toLowerCase().includes(q) ||
      (item.username || '').toLowerCase().includes(q) ||
      (item.email || '').toLowerCase().includes(q) ||
      (item.assigned || '').toLowerCase().includes(q) ||
      (item.id || '').toLowerCase().includes(q);
    const matchesType = typeFilter === 'All' || item.type === typeFilter;
    const matchesStatus = statusFilter === 'All' || item.status === statusFilter;
    return matchesSearch && matchesType && matchesStatus;
  });

  return (
    <div className="aa-container">
      {/* Header */}
      <div className="aa-header-row">
        <div>
          <h1 className="aa-title">Admin Accounts</h1>
          <p className="aa-breadcrumb">
            Admizan Panel / Super Admin / Admin Accounts
          </p>
        </div>

        <button
          type="button"
          onClick={() => setActivePage && setActivePage('create-account')}
          className="aa-create-btn"
        >
          <span>+ Create Admin Account</span>
        </button>
      </div>

      {/* Filters */}
      <div className="aa-filter-card">
        <div className="aa-search-box">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by ID, name, username, email, or assigned college..."
            className="aa-search-input aa-search-input-plain"
          />
        </div>

        <div className="aa-filter-group">
          <span className="aa-filter-label">Type:</span>
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="aa-select"
          >
            <option value="All">All Types</option>
            <option value="College Admin">College Admin</option>
            <option value="Consultation Admin">Consultation Admin</option>
          </select>
        </div>

        <div className="aa-filter-group">
          <span className="aa-filter-label">Status:</span>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="aa-select"
          >
            <option value="All">All Status</option>
            <option value="Active">Active</option>
            <option value="Inactive">Inactive</option>
          </select>
        </div>

        <button
          type="button"
          onClick={() => {
            setSearch('');
            setTypeFilter('All');
            setStatusFilter('All');
          }}
          className="aa-reset-btn"
        >
          Reset Filters
        </button>
      </div>

      {/* Accounts Table */}
      <div className="aa-table-card">
        <div className="aa-table-scroll">
          <table className="aa-table">
            <thead>
              <tr>
                <th>Admin ID</th>
                <th>Full Name</th>
                <th>Username</th>
                <th>Account Type</th>
                <th>Assigned College / Consultancy</th>
                <th>Status</th>
                <th className="aa-th-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="7" className="aa-loading-cell">
                    Loading admin accounts...
                  </td>
                </tr>
              ) : filteredAccounts.length > 0 ? (
                filteredAccounts.map((acc) => (
                  <tr key={acc.id || acc.username} className="aa-tr">
                    <td className="aa-td aa-td-id">{acc.id}</td>
                    <td className="aa-td aa-td-name">{acc.name}</td>
                    <td className="aa-td aa-td-user">{acc.username}</td>
                    <td className="aa-td">
                      <span className="aad-type-pill">{acc.type}</span>
                    </td>
                    <td className="aa-td aa-td-muted">{acc.assigned}</td>
                    <td className="aa-td">
                      <span
                        className={`aad-status-badge ${
                          (acc.status || 'Active') === 'Active' ? 'active' : 'inactive'
                        }`}
                      >
                        {acc.status || 'Active'}
                      </span>
                    </td>
                    <td className="aa-td aa-td-right">
                      <div className="aa-actions-group">
                        <button
                          type="button"
                          onClick={() => handleOpenDetails(acc)}
                          className="aa-row-view-btn"
                        >
                          View
                        </button>
                        <button
                          type="button"
                          onClick={() => handleStartEdit(acc)}
                          className="aa-row-edit-btn"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeletingAccount(acc)}
                          className="aa-row-delete-btn"
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="7">
                    <div className="aa-empty-box">
                      <p className="aa-empty-title">No Admin Accounts Found</p>
                      <p className="aa-empty-desc">
                        No records match your current filter or no accounts are available yet.
                      </p>
                      <button
                        type="button"
                        onClick={() => handleOpenDetails(DUMMY_SELECTED_ADMIN)}
                        className="aad-edit-btn"
                      >
                        Preview Dummy Account Details
                      </button>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="aa-pagination">
          <span>
            {USE_DUMMY_API ? 'Source: Dummy Database (API Pending)' : 'Source: Backend API'}
          </span>
          <span>Showing {filteredAccounts.length} accounts</span>
        </div>
      </div>

      {/* Edit Admin Account Modal */}
      {editingAccount && (
        <div className="aa-modal-backdrop" onClick={() => setEditingAccount(null)}>
          <div className="aa-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="aa-modal-header">
              <div>
                <h3 className="aa-modal-title">Edit Admin Account</h3>
                <p className="aa-modal-sub">
                  Update details for {editingAccount.id} ({editingAccount.name})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingAccount(null)}
                className="aa-modal-close"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="aa-modal-form">
              <div className="ca-grid-2">
                <div>
                  <label className="ca-label">Full Name *</label>
                  <input
                    type="text"
                    className="ca-input"
                    value={editingAccount.name || ''}
                    onChange={(e) =>
                      setEditingAccount((prev) => ({ ...prev, name: e.target.value }))
                    }
                    required
                  />
                </div>

                <div>
                  <label className="ca-label">Username *</label>
                  <input
                    type="text"
                    className="ca-input"
                    value={editingAccount.username || ''}
                    onChange={(e) =>
                      setEditingAccount((prev) => ({ ...prev, username: e.target.value }))
                    }
                    required
                  />
                </div>
              </div>

              <div className="ca-grid-2">
                <div>
                  <label className="ca-label">Account Type *</label>
                  <select
                    className="ca-input"
                    value={editingAccount.type || 'College Admin'}
                    onChange={(e) =>
                      setEditingAccount((prev) => ({ ...prev, type: e.target.value }))
                    }
                  >
                    <option value="College Admin">College Admin</option>
                    <option value="Consultation Admin">Consultation Admin</option>
                  </select>
                </div>

                <div>
                  <label className="ca-label">Status *</label>
                  <select
                    className="ca-input"
                    value={editingAccount.status || 'Active'}
                    onChange={(e) =>
                      setEditingAccount((prev) => ({ ...prev, status: e.target.value }))
                    }
                  >
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="ca-label">Assigned College / Consultancy *</label>
                <input
                  type="text"
                  className="ca-input"
                  value={editingAccount.assigned || ''}
                  onChange={(e) =>
                    setEditingAccount((prev) => ({ ...prev, assigned: e.target.value }))
                  }
                  required
                />
              </div>

              <div className="aa-modal-footer">
                <button
                  type="button"
                  onClick={() => setEditingAccount(null)}
                  className="aa-reset-btn"
                >
                  Cancel
                </button>
                <button type="submit" className="aa-create-btn">
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deletingAccount && (
        <div className="aa-modal-backdrop" onClick={() => setDeletingAccount(null)}>
          <div
            className="aa-modal-card aa-delete-modal-card"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="aa-modal-header">
              <div>
                <h3 className="aa-modal-title">Delete Admin Account</h3>
                <p className="aa-modal-sub">
                  Are you sure you want to delete{' '}
                  <strong>{deletingAccount.name}</strong> ({deletingAccount.id})?
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDeletingAccount(null)}
                className="aa-modal-close"
              >
                ✕
              </button>
            </div>

            <div className="aa-modal-footer">
              <button
                type="button"
                onClick={() => setDeletingAccount(null)}
                className="aa-reset-btn"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="aa-confirm-delete-btn"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}