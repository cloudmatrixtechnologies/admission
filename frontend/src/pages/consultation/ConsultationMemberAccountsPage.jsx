import React, { useEffect, useState } from "react";
import "./ConsultationMemberAccounts.css";

const CONSULTATION_MEMBERS_STORAGE_KEY = "admizan_consultation_members_v1";

const CONSULTATION_MEMBER_ROLES = [
  "Senior Career Counsellor",
  "Admission Advisor",
  "Student Guidance Executive",
  "Follow-up Coordinator",
];

function EyeIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

function EditIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
      <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
    </svg>
  );
}

function TrashIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <polyline points="3 6 5 6 21 6" />
      <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
      <line x1="10" y1="11" x2="10" y2="17" />
      <line x1="14" y1="11" x2="14" y2="17" />
    </svg>
  );
}

function loadSavedMembers() {
  try {
    const raw = localStorage.getItem(CONSULTATION_MEMBERS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function ConsultationMemberAccountsPage() {
  const [fullName, setFullName] = useState("");
  const [role, setRole] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [members, setMembers] = useState(loadSavedMembers);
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
    updateGuidanceStatus: true,
    recommendColleges: true,
    manageFollowUps: false,
  });

  useEffect(() => {
    try {
      localStorage.setItem(CONSULTATION_MEMBERS_STORAGE_KEY, JSON.stringify(members));
    } catch {
      // Ignore storage write error
    }
  }, [members]);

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

    const created = {
      id: Date.now(),
      fullName: trimmedName,
      role: role || "Senior Career Counsellor",
      username: trimmedUsername,
      password,
      createdAt: new Date().toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }),
    };

    setMembers((prev) => [created, ...prev]);
    setViewingMemberId(created.id);
    setSuccessMsg(`Member account created for ${created.fullName}.`);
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
      setErrorMsg("Please enter valid Full Name, Username, and Password (min 6 characters).");
      return;
    }

    setErrorMsg("");
    setMembers((prev) =>
      prev.map((m) =>
        m.id === id
          ? {
              ...m,
              fullName: trimmedName,
              role: editDraft.role || "Senior Career Counsellor",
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

  const activeDetailMember = members.find((m) => m.id === viewingMemberId) || null;

  return (
    <div className="cma-stack">
      <div className="cma-card">
        <h2 className="cma-card-title">Create Member Login</h2>
        <form onSubmit={handleCreateMember} className="cma-form" noValidate>
          {errorMsg && <div className="cma-alert-error">{errorMsg}</div>}
          {successMsg && <div className="cma-alert-success">{successMsg}</div>}

          <div className="cma-field">
            <label htmlFor="cma-name" className="cma-label">
              Member Full Name <span className="cma-required">*</span>
            </label>
            <input
              id="cma-name"
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Enter member name"
              className="cma-input"
            />
          </div>

          <div className="cma-field">
            <label htmlFor="cma-role" className="cma-label">Member Role</label>
            <select
              id="cma-role"
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="cma-select"
            >
              <option value="">Select member role</option>
              {CONSULTATION_MEMBER_ROLES.map((opt) => (
                <option key={opt} value={opt}>{opt}</option>
              ))}
            </select>
          </div>

          <div className="cma-field">
            <label htmlFor="cma-username" className="cma-label">
              Username <span className="cma-required">*</span>
            </label>
            <input
              id="cma-username"
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Create username"
              className="cma-input"
            />
          </div>

          <div className="cma-field">
            <label htmlFor="cma-password" className="cma-label">
              Temporary Password <span className="cma-required">*</span>
            </label>
            <div className="cma-password-wrap">
              <input
                id="cma-password"
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                className="cma-input"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="cma-toggle-pass-btn"
              >
                {showPassword ? "Hide" : "Show"}
              </button>
            </div>
          </div>

          <button type="submit" className="cma-submit-btn">
            <span>👤+ Create Username &amp; Password</span>
          </button>
        </form>
        <p className="cma-note">
          Production note: passwords must be securely hashed and permissions enforced on the backend.
        </p>
      </div>

      <div className="cma-card">
        <h2 className="cma-card-title">Existing Members</h2>
        {members.length === 0 ? (
          <div className="cma-empty">
            <div className="cma-empty-icon">👥</div>
            <div className="cma-empty-count">0</div>
            <p className="cma-empty-sub">Created member accounts appear here.</p>
          </div>
        ) : (
          <>
            <div className="cma-member-list">
              {members.map((member) => {
                const isEditing = editingMemberId === member.id;
                return (
                  <div key={member.id} className="cma-member-item">
                    <div className="cma-member-main">
                      <p className="cma-member-name">{member.fullName}</p>
                      <p className="cma-member-meta">
                        @{member.username} • Temp Password: {member.password}
                      </p>
                      <div className="cma-member-subdetails">
                        <span>Created: {member.createdAt}</span>
                      </div>
                    </div>

                    <div className="cma-member-actions">
                      <span className="cma-role-pill">{member.role}</span>
                      <button
                        type="button"
                        onClick={() =>
                          setViewingMemberId((prev) => (prev === member.id ? null : member.id))
                        }
                        className="cma-icon-btn view"
                        title="View Member Details"
                        aria-label={`View ${member.fullName}`}
                      >
                        <EyeIcon />
                      </button>
                      <button
                        type="button"
                        onClick={() => (isEditing ? setEditingMemberId(null) : handleStartEdit(member))}
                        className="cma-icon-btn edit"
                        title="Edit Member"
                        aria-label={`Edit ${member.fullName}`}
                      >
                        <EditIcon />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemoveMember(member.id)}
                        className="cma-icon-btn remove"
                        title="Remove Member"
                        aria-label={`Remove ${member.fullName}`}
                      >
                        <TrashIcon />
                      </button>
                    </div>

                    {isEditing && (
                      <div className="cma-edit-box">
                        <div className="cma-field">
                          <label className="cma-label">Full Name</label>
                          <input
                            type="text"
                            value={editDraft.fullName}
                            onChange={(e) => setEditDraft((p) => ({ ...p, fullName: e.target.value }))}
                            className="cma-input"
                          />
                        </div>
                        <div className="cma-field">
                          <label className="cma-label">Role</label>
                          <select
                            value={editDraft.role}
                            onChange={(e) => setEditDraft((p) => ({ ...p, role: e.target.value }))}
                            className="cma-select"
                          >
                            {CONSULTATION_MEMBER_ROLES.map((opt) => (
                              <option key={opt} value={opt}>{opt}</option>
                            ))}
                          </select>
                        </div>
                        <div className="cma-field">
                          <label className="cma-label">Username</label>
                          <input
                            type="text"
                            value={editDraft.username}
                            onChange={(e) => setEditDraft((p) => ({ ...p, username: e.target.value }))}
                            className="cma-input"
                          />
                        </div>
                        <div className="cma-field">
                          <label className="cma-label">Temporary Password</label>
                          <input
                            type="text"
                            value={editDraft.password}
                            onChange={(e) => setEditDraft((p) => ({ ...p, password: e.target.value }))}
                            className="cma-input"
                          />
                        </div>
                        <div style={{ display: "flex", gap: "8px" }}>
                          <button type="button" onClick={() => handleSaveEdit(member.id)} className="cma-primary-btn">
                            Save
                          </button>
                          <button type="button" onClick={() => setEditingMemberId(null)} className="cma-secondary-btn">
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
              <div className="cma-detail-box">
                <div className="cma-detail-header">
                  <h3 className="cma-detail-title">Member Details — {activeDetailMember.fullName}</h3>
                  <button type="button" onClick={() => setViewingMemberId(null)} className="cma-secondary-btn">
                    Close
                  </button>
                </div>
                <div className="cma-detail-grid">
                  <div>
                    <span className="cma-detail-label">Full Name</span>
                    <span className="cma-detail-val">{activeDetailMember.fullName}</span>
                  </div>
                  <div>
                    <span className="cma-detail-label">Username</span>
                    <span className="cma-detail-val">@{activeDetailMember.username}</span>
                  </div>
                  <div>
                    <span className="cma-detail-label">Assigned Role</span>
                    <span className="cma-detail-val">{activeDetailMember.role}</span>
                  </div>
                  <div>
                    <span className="cma-detail-label">Temporary Password</span>
                    <span className="cma-detail-val">{activeDetailMember.password}</span>
                  </div>
                  <div>
                    <span className="cma-detail-label">Created On</span>
                    <span className="cma-detail-val">{activeDetailMember.createdAt}</span>
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      <div className="cma-card">
        <h2 className="cma-card-title">Account Permissions</h2>
        <div className="cma-perm-banner">
          <span>ⓘ</span>
          <span>Member access should be restricted according to the assigned role.</span>
        </div>
        <div className="cma-perm-list">
          <label className="cma-perm-row">
            <span>View manager-assigned leads</span>
            <input
              type="checkbox"
              checked={permissions.viewAssignedLeads}
              onChange={() => setPermissions((p) => ({ ...p, viewAssignedLeads: !p.viewAssignedLeads }))}
            />
          </label>
          <label className="cma-perm-row">
            <span>Update counselling &amp; guidance status</span>
            <input
              type="checkbox"
              checked={permissions.updateGuidanceStatus}
              onChange={() => setPermissions((p) => ({ ...p, updateGuidanceStatus: !p.updateGuidanceStatus }))}
            />
          </label>
          <label className="cma-perm-row">
            <span>Recommend colleges &amp; courses</span>
            <input
              type="checkbox"
              checked={permissions.recommendColleges}
              onChange={() => setPermissions((p) => ({ ...p, recommendColleges: !p.recommendColleges }))}
            />
          </label>
          <label className="cma-perm-row">
            <span>Manage student follow-up schedules</span>
            <input
              type="checkbox"
              checked={permissions.manageFollowUps}
              onChange={() => setPermissions((p) => ({ ...p, manageFollowUps: !p.manageFollowUps }))}
            />
          </label>
        </div>
      </div>
    </div>
  );
}