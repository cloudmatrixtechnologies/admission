import React, { useEffect, useState } from 'react';
import './AdminAccounts.css';
import './CreateAdminAccountPage.css';
import AdminAccountDetailsPage, { DUMMY_SELECTED_ADMIN } from './AdminAccountDetailsPage';
import { superAdminApi } from '../../services/apiClient';
import { useAuth } from '../../context/AuthContext';

async function fetchAdminAccountsFromApi(role) {
  const result = await superAdminApi.listAdmins({}, { role });
  return Array.isArray(result) ? result : result?.data || [];
}

function getAccountKey(item, index) {
  return item._id || item.id || item.email || `${item.name || 'admin'}-${index}`;
}

export default function AdminAccountsPage({
  accountsList,
  onUpdateAccount,
  setActivePage,
  onViewDetails,
}) {
  const { user } = useAuth();
  const currentRole = user?.role;

  const [localAccounts, setLocalAccounts] = useState(
    Array.isArray(accountsList) ? accountsList : []
  );
  const [loading, setLoading] = useState(!Array.isArray(accountsList));
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [viewingAccount, setViewingAccount] = useState(null);
  const [editingAccount, setEditingAccount] = useState(null);

  useEffect(() => {
    if (Array.isArray(accountsList)) {
      setLocalAccounts(accountsList);
      setLoading(false);
      return;
    }

    if (!currentRole) {
      setLoading(false);
      return;
    }

    let active = true;
    setLoading(true);
    fetchAdminAccountsFromApi(currentRole)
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
  }, [accountsList, currentRole]);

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

    const matchKey = (item) => item._id || item.id || item.email || item.name;

    setLocalAccounts((prev) =>
      prev.map((item) =>
        matchKey(item) === matchKey(editingAccount)
          ? { ...item, ...editingAccount }
          : item
      )
    );

    if (onUpdateAccount) {
      onUpdateAccount(editingAccount);
    }

    if (
      viewingAccount &&
      matchKey(viewingAccount) === matchKey(editingAccount)
    ) {
      setViewingAccount(editingAccount);
    }

    setEditingAccount(null);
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
      (item.email || '').toLowerCase().includes(q) ||
      (item.assigned || '').toLowerCase().includes(q) ||
      (item.id || item._id || '').toLowerCase().includes(q);
    const matchesType =
      typeFilter === 'All' ||
      (item.type || '').toLowerCase() === typeFilter.toLowerCase();
    const matchesStatus = statusFilter === 'All' || item.status === statusFilter;
    return matchesSearch && matchesType && matchesStatus;
  });

  return (
    <div className="aa-container">
      {/* Header */}
      <div className="aa-header-row">
        <div className="dashboard-header-box">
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
            placeholder="Search by ID, name, email, or assigned college..."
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
            <option value="Manager Admin">Manager Admin</option>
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
                <th>Account Type</th>
                <th>Assigned College / Consultancy</th>
                <th>Status</th>
                <th className="aa-th-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="6" className="aa-loading-cell">
                    Loading admin accounts...
                  </td>
                </tr>
              ) : filteredAccounts.length > 0 ? (
                filteredAccounts.map((acc, index) => (
                  <tr key={getAccountKey(acc, index)} className="aa-tr">
                    <td className="aa-td aa-td-id">{acc.id || acc._id}</td>
                    <td className="aa-td aa-td-name">{acc.name}</td>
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
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="6">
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
          <span>Source: Backend API</span>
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
                  Update details for {editingAccount.id || editingAccount._id} ({editingAccount.name})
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
                  <label className="ca-label">Account Type *</label>
                  <select
                    className="ca-input"
                    value={editingAccount.type || 'College Admin'}
                    onChange={(e) =>
                      setEditingAccount((prev) => ({ ...prev, type: e.target.value }))
                    }
                  >
                    <option value="Manager Admin">Manager Admin</option>
                    <option value="College Admin">College Admin</option>
                    <option value="Consultation Admin">Consultation Admin</option>
                  </select>
                </div>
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
    </div>
  );
}