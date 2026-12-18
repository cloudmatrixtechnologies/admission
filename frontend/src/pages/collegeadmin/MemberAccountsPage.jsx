import React, { useState } from "react";
import "./MemberAccountsPage.css";

const ROLE_OPTIONS = [
  "Admissions Coordinator",
  "Counselor",
  "Document Verifier",
  "Quota Officer",
];

function EyeIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

function EditIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
      <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
    </svg>
  );
}

function TrashIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <polyline points="3 6 5 6 21 6" />
      <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
      <line x1="10" y1="11" x2="10" y2="17" />
      <line x1="14" y1="11" x2="14" y2="17" />
    </svg>
  );
}

export default function MemberAccountsPage() {
  const [fullName, setFullName] = useState("");
  const [role, setRole] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [members, setMembers] = useState([]);
  const [viewingMemberId, setViewingMemberId] = useState(null);
  const [editingMemberId, setEditingMemberId] = useState(null);
  const [editDraft, setEditDraft] = useState({
    fullName: "",
    role: "",
    username: "",
    password: "",
  });

  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  const [permissions, setPermissions] = useState({
    viewAssignedLeads: true,
    updateLeadStatus: true,
    verifyDocuments: false,
    manageQuota: false,
  });

  const togglePermission = (key) => {
    setPermissions((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const handleCreateMember = (e) => {
    e.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");

    const trimmedName = fullName.trim();
    const trimmedUsername = username.trim();

    if (!trimmedName || !trimmedUsername || password.length < 6) {
      setErrorMsg(
        "Please enter Member Full Name, Username, and Temporary Password (min 6 characters)."
      );
      return;
    }

    const newMember = {
      id: Date.now(),
      fullName: trimmedName,
      role: role || "Admissions Coordinator",
      username: trimmedUsername,
      password,
      createdAt: new Date().toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }),
      permissions: { ...permissions },
    };

    setMembers((prev) => [newMember, ...prev]);
    setViewingMemberId(newMember.id);
    setSuccessMsg(`Member account created for ${newMember.fullName}.`);

    setFullName("");
    setRole("");
    setUsername("");
    setPassword("");
    setShowPassword(false);
  };

  const handleStartEdit = (member) => {
    setEditingMemberId(member.id);
    setEditDraft({
      fullName: member.fullName,
      role: member.role,
      username: member.username,
      password: member.password,
    });
  };

  const handleSaveEdit = (id) => {
    const trimmedName = editDraft.fullName.trim();
    const trimmedUsername = editDraft.username.trim();
    if (!trimmedName || !trimmedUsername || editDraft.password.length < 6) {
      setErrorMsg(
        "Please enter valid Full Name, Username, and Password (min 6 characters) when updating."
      );
      return;
    }

    setErrorMsg("");
    setMembers((prev) =>
      prev.map((m) =>
        m.id === id
          ? {
              ...m,
              fullName: trimmedName,
              role: editDraft.role || "Admissions Coordinator",
              username: trimmedUsername,
              password: editDraft.password,
            }
          : m
      )
    );
    setEditingMemberId(null);
    setSuccessMsg(`Updated details for ${trimmedName}.`);
  };

  const handleRemoveMember = (id) => {
    setMembers((prev) => prev.filter((item) => item.id !== id));
    if (viewingMemberId === id) setViewingMemberId(null);
    if (editingMemberId === id) setEditingMemberId(null);
  };

  const activeDetailMember =
    members.find((m) => m.id === viewingMemberId) || null;

  return (
    <section className="map-container" aria-label="Member Accounts">
      <div className="map-header">
        <h1 className="map-title">Member Accounts</h1>
        <p className="map-subtitle">
          Create username and temporary password for staff under this College Admin.
        </p>
      </div>

      <div className="map-stack">
        {/* 1. Create Member Login */}
        <div className="map-card">
          <h2 className="map-card-title">Create Member Login</h2>

          <form onSubmit={handleCreateMember} className="map-form" noValidate>
            {errorMsg && <div className="map-alert-error">{errorMsg}</div>}
            {successMsg && <div className="map-alert-success">{successMsg}</div>}

            <div className="map-field">
              <label htmlFor="map-full-name" className="map-label">
                Member Full Name <span className="map-required">*</span>
              </label>
              <input
                id="map-full-name"
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Enter member name"
                className="map-input"
              />
            </div>

            <div className="map-field">
              <label htmlFor="map-role" className="map-label">
                Member Role
              </label>
              <select
                id="map-role"
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="map-select"
              >
                <option value="">Select member role</option>
                {ROLE_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>

            <div className="map-field">
              <label htmlFor="map-username" className="map-label">
                Username <span className="map-required">*</span>
              </label>
              <input
                id="map-username"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Create username"
                className="map-input"
              />
            </div>

            <div className="map-field">
              <label htmlFor="map-password" className="map-label">
                Temporary Password <span className="map-required">*</span>
              </label>
              <div className="map-password-wrap">
                <input
                  id="map-password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="map-input"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="map-toggle-pass-btn"
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>
            </div>

            <button type="submit" className="map-submit-btn">
              <span>👤+ Create Username &amp; Password</span>
            </button>
          </form>

          <p className="map-note">
            Production note: passwords must be securely hashed and permissions enforced on the backend.
          </p>
        </div>

        {/* 2. Existing Members */}
        <div className="map-card">
          <h2 className="map-card-title">Existing Members</h2>

          {members.length === 0 ? (
            <div className="map-empty-members">
              <div className="map-empty-icon">👥</div>
              <div className="map-empty-count">0</div>
              <p className="map-empty-sub">Created member accounts appear here.</p>
            </div>
          ) : (
            <>
              <div className="map-member-list">
                {members.map((member) => {
                  const isEditing = editingMemberId === member.id;
                  return (
                    <div key={member.id} className="map-member-item">
                      <div className="map-member-main">
                        <p className="map-member-name">{member.fullName}</p>
                        <p className="map-member-meta">
                          @{member.username} • Temp Password: {member.password}
                        </p>
                        <div className="map-member-subdetails">
                          <span>Created: {member.createdAt}</span>
                        </div>
                      </div>

                      <div className="map-member-actions">
                        <span className="map-role-pill">{member.role}</span>

                        <button
                          type="button"
                          onClick={() =>
                            setViewingMemberId((prev) =>
                              prev === member.id ? null : member.id
                            )
                          }
                          className="map-icon-btn view"
                          title="View Member Details"
                          aria-label={`View ${member.fullName}`}
                        >
                          <EyeIcon />
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            isEditing
                              ? setEditingMemberId(null)
                              : handleStartEdit(member)
                          }
                          className="map-icon-btn edit"
                          title="Edit Member"
                          aria-label={`Edit ${member.fullName}`}
                        >
                          <EditIcon />
                        </button>

                        <button
                          type="button"
                          onClick={() => handleRemoveMember(member.id)}
                          className="map-icon-btn remove"
                          title="Remove Member"
                          aria-label={`Remove ${member.fullName}`}
                        >
                          <TrashIcon />
                        </button>
                      </div>

                      {isEditing && (
                        <div className="map-edit-box">
                          <div className="map-field">
                            <label className="map-label">Full Name</label>
                            <input
                              type="text"
                              value={editDraft.fullName}
                              onChange={(e) =>
                                setEditDraft((prev) => ({
                                  ...prev,
                                  fullName: e.target.value,
                                }))
                              }
                              className="map-input"
                            />
                          </div>

                          <div className="map-field">
                            <label className="map-label">Role</label>
                            <select
                              value={editDraft.role}
                              onChange={(e) =>
                                setEditDraft((prev) => ({
                                  ...prev,
                                  role: e.target.value,
                                }))
                              }
                              className="map-select"
                            >
                              {ROLE_OPTIONS.map((opt) => (
                                <option key={opt} value={opt}>
                                  {opt}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div className="map-field">
                            <label className="map-label">Username</label>
                            <input
                              type="text"
                              value={editDraft.username}
                              onChange={(e) =>
                                setEditDraft((prev) => ({
                                  ...prev,
                                  username: e.target.value,
                                }))
                              }
                              className="map-input"
                            />
                          </div>

                          <div className="map-field">
                            <label className="map-label">Temporary Password</label>
                            <input
                              type="text"
                              value={editDraft.password}
                              onChange={(e) =>
                                setEditDraft((prev) => ({
                                  ...prev,
                                  password: e.target.value,
                                }))
                              }
                              className="map-input"
                            />
                          </div>

                          <div className="map-edit-actions">
                            <button
                              type="button"
                              onClick={() => handleSaveEdit(member.id)}
                              className="map-save-btn"
                            >
                              Save
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingMemberId(null)}
                              className="map-cancel-btn"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {activeDetailMember && (
                <div className="map-detail-box">
                  <div className="map-detail-header">
                    <h3 className="map-detail-title">
                      Member Details — {activeDetailMember.fullName}
                    </h3>
                    <button
                      type="button"
                      onClick={() => setViewingMemberId(null)}
                      className="map-cancel-btn"
                    >
                      Close
                    </button>
                  </div>
                  <div className="map-detail-grid">
                    <div>
                      <span className="map-detail-label">Full Name</span>
                      <span className="map-detail-val">
                        {activeDetailMember.fullName}
                      </span>
                    </div>
                    <div>
                      <span className="map-detail-label">Username</span>
                      <span className="map-detail-val">
                        @{activeDetailMember.username}
                      </span>
                    </div>
                    <div>
                      <span className="map-detail-label">Assigned Role</span>
                      <span className="map-detail-val">
                        {activeDetailMember.role}
                      </span>
                    </div>
                    <div>
                      <span className="map-detail-label">Temporary Password</span>
                      <span className="map-detail-val">
                        {activeDetailMember.password}
                      </span>
                    </div>
                    <div>
                      <span className="map-detail-label">Created On</span>
                      <span className="map-detail-val">
                        {activeDetailMember.createdAt}
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* 3. Account Permissions */}
        <div className="map-card">
          <h2 className="map-card-title">Account Permissions</h2>

          <div className="map-perm-banner">
            <span>ⓘ</span>
            <span>
              Member access should be restricted according to the assigned role.
            </span>
          </div>

          <div className="map-perm-list">
            <label className="map-perm-row">
              <span>View assigned college leads</span>
              <input
                type="checkbox"
                checked={permissions.viewAssignedLeads}
                onChange={() => togglePermission("viewAssignedLeads")}
              />
            </label>
            <label className="map-perm-row">
              <span>Update application status</span>
              <input
                type="checkbox"
                checked={permissions.updateLeadStatus}
                onChange={() => togglePermission("updateLeadStatus")}
              />
            </label>
            <label className="map-perm-row">
              <span>Verify student documents</span>
              <input
                type="checkbox"
                checked={permissions.verifyDocuments}
                onChange={() => togglePermission("verifyDocuments")}
              />
            </label>
            <label className="map-perm-row">
              <span>Manage course seat quota</span>
              <input
                type="checkbox"
                checked={permissions.manageQuota}
                onChange={() => togglePermission("manageQuota")}
              />
            </label>
          </div>
        </div>
      </div>
    </section>
  );
}