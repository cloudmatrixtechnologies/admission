import React, { useEffect, useState } from "react";
import "./ConsultationMemberAccounts.css";

const STAFF_API_URL = "/api/consultation/staff";
const CONSULTATION_MEMBERS_STORAGE_KEY = "admizan_consultation_members_v1";

const DEFAULT_PERMISSIONS = {
  viewLeads: true,
  updateLeads: true,
  viewStudents: true,
  viewCertificates: false,
  manageFollowUps: false,
};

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

function normalizeStaffRecord(item) {
  return {
    id: item._id || item.id,
    _id: item._id || item.id,
    fullName: item.fullName || "",
    mobileNumber: item.mobileNumber || "",
    role: item.role || "consultationStaff",
    status: item.status || "pending",
    permissions: {
      ...DEFAULT_PERMISSIONS,
      ...(item.permissions || {}),
    },
    createdAt: item.createdAt || new Date().toISOString(),
  };
}

export default function ConsultationMemberAccountsPage() {
  const [fullName, setFullName] = useState("");
  const [mobileNumber, setMobileNumber] = useState("");
  const [mobileCountry, setMobileCountry] = useState("IN");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [members, setMembers] = useState(loadSavedMembers);
  const [isBackendConnected, setIsBackendConnected] = useState(false);

  const [viewingMemberId, setViewingMemberId] = useState(null);
  const [editingMemberId, setEditingMemberId] = useState(null);
  const [editDraft, setEditDraft] = useState({
    fullName: "",
    status: "pending",
    permissions: { ...DEFAULT_PERMISSIONS },
  });

  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [permissions, setPermissions] = useState({ ...DEFAULT_PERMISSIONS });

  // Automatic backend sync: backend data vandhaa dummy data replace aagidum
  useEffect(() => {
    let isMounted = true;

    const fetchStaffFromBackend = async () => {
      try {
        const res = await fetch(STAFF_API_URL, {
          method: "GET",
          credentials: "include",
        });

        if (!res.ok) return;

        const result = await res.json();
        if (!isMounted || !result?.success || !Array.isArray(result.data)) {
          return;
        }

        const realStaff = result.data.map(normalizeStaffRecord);
        setMembers(realStaff);
        setIsBackendConnected(true);
      } catch {
        // Backend offline-aa irundhaa localStorage dummy data continue aagum
      }
    };

    fetchStaffFromBackend();

    return () => {
      isMounted = false;
    };
  }, []);

  // Backend connect aagala na mattum localStorage dummy store-la save pannum
  useEffect(() => {
    if (isBackendConnected) return;
    try {
      localStorage.setItem(CONSULTATION_MEMBERS_STORAGE_KEY, JSON.stringify(members));
    } catch {
      // Ignore storage write error
    }
  }, [members, isBackendConnected]);

  const handleCreateMember = async (e) => {
    e.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");

    const trimmedName = fullName.trim();
    const trimmedMobile = mobileNumber.trim();

    if (!trimmedName || !trimmedMobile || password.length < 8) {
      setErrorMsg(
        "Please enter Full Name, Mobile Number, and Temporary Password (minimum 8 characters)."
      );
      return;
    }

    const payload = {
      fullName: trimmedName,
      mobileNumber: trimmedMobile,
      mobileCountry,
      password,
      permissions,
    };

    try {
      const res = await fetch(STAFF_API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(payload),
      });

      const result = await res.json();

      if (!res.ok) {
        setErrorMsg(result?.message || "Failed to create Consultation Staff.");
        return;
      }

      const created = normalizeStaffRecord(result.data);
      setIsBackendConnected(true);
      setMembers((prev) => [created, ...prev]);
      setViewingMemberId(created.id);
      setSuccessMsg(`Member account created for ${created.fullName} (status: ${created.status}).`);
    } catch {
      // Offline fallback using exact backend variable names
      const fallbackCreated = normalizeStaffRecord({
        id: String(Date.now()),
        fullName: trimmedName,
        mobileNumber: trimmedMobile,
        role: "consultationStaff",
        status: "pending",
        permissions: { ...permissions },
        createdAt: new Date().toLocaleString("en-IN", {
          day: "2-digit",
          month: "short",
          year: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        }),
      });
      setMembers((prev) => [fallbackCreated, ...prev]);
      setViewingMemberId(fallbackCreated.id);
      setSuccessMsg(`Member account created for ${fallbackCreated.fullName}.`);
    }

    setFullName("");
    setMobileNumber("");
    setPassword("");
    setShowPassword(false);
  };

  const handleStartEdit = (member) => {
    setEditingMemberId(member.id);
    setEditDraft({
      fullName: member.fullName,
      status: member.status || "pending",
      permissions: { ...DEFAULT_PERMISSIONS, ...(member.permissions || {}) },
    });
  };

  const handleSaveEdit = async (id) => {
    const trimmedName = editDraft.fullName.trim();
    if (!trimmedName) {
      setErrorMsg("Please enter a valid staff name.");
      return;
    }

    setErrorMsg("");
    const updatePayload = {
      fullName: trimmedName,
      status: editDraft.status,
      permissions: editDraft.permissions,
    };

    try {
      const res = await fetch(`${STAFF_API_URL}/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(updatePayload),
      });

      const result = await res.json();

      if (res.ok && result?.success) {
        const updated = normalizeStaffRecord(result.data);
        setIsBackendConnected(true);
        setMembers((prev) => prev.map((m) => (m.id === id ? updated : m)));
        setEditingMemberId(null);
        setSuccessMsg(`Updated details for ${trimmedName}.`);
        return;
      }

      if (!res.ok) {
        setErrorMsg(result?.message || "Failed to update staff account.");
        return;
      }
    } catch {
      // Offline fallback
    }

    setMembers((prev) =>
      prev.map((m) => (m.id === id ? { ...m, ...updatePayload } : m))
    );
    setEditingMemberId(null);
    setSuccessMsg(`Updated details for ${trimmedName}.`);
  };

  const handleRemoveMember = async (id) => {
    try {
      const res = await fetch(`${STAFF_API_URL}/${id}`, {
        method: "DELETE",
        credentials: "include",
      });
      if (res.ok) {
        setIsBackendConnected(true);
      }
    } catch {
      // Offline fallback
    }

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
            <label htmlFor="cma-mobile" className="cma-label">
              Mobile Number <span className="cma-required">*</span>
            </label>
            <div style={{ display: "flex", gap: "8px" }}>
              <input
                type="text"
                value={mobileCountry}
                onChange={(e) => setMobileCountry(e.target.value.toUpperCase())}
                style={{ width: "70px" }}
                className="cma-input"
                aria-label="Country Code"
              />
              <input
                id="cma-mobile"
                type="tel"
                value={mobileNumber}
                onChange={(e) => setMobileNumber(e.target.value)}
                placeholder="Enter mobile number"
                className="cma-input"
              />
            </div>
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
                placeholder="Minimum 8 characters"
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
            <span>👤+ Create Staff Account</span>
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
                        {member.mobileNumber} • Status: {member.status}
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
                          <label className="cma-label">Status</label>
                          <select
                            value={editDraft.status}
                            onChange={(e) => setEditDraft((p) => ({ ...p, status: e.target.value }))}
                            className="cma-select"
                          >
                            <option value="pending">pending</option>
                            <option value="active">active</option>
                            <option value="blocked">blocked</option>
                          </select>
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
                    <span className="cma-detail-label">Mobile Number</span>
                    <span className="cma-detail-val">{activeDetailMember.mobileNumber}</span>
                  </div>
                  <div>
                    <span className="cma-detail-label">Assigned Role</span>
                    <span className="cma-detail-val">{activeDetailMember.role}</span>
                  </div>
                  <div>
                    <span className="cma-detail-label">Status</span>
                    <span className="cma-detail-val">{activeDetailMember.status}</span>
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
            <span>View leads</span>
            <input
              type="checkbox"
              checked={permissions.viewLeads}
              onChange={() => setPermissions((p) => ({ ...p, viewLeads: !p.viewLeads }))}
            />
          </label>
          <label className="cma-perm-row">
            <span>Update leads</span>
            <input
              type="checkbox"
              checked={permissions.updateLeads}
              onChange={() => setPermissions((p) => ({ ...p, updateLeads: !p.updateLeads }))}
            />
          </label>
          <label className="cma-perm-row">
            <span>View students</span>
            <input
              type="checkbox"
              checked={permissions.viewStudents}
              onChange={() => setPermissions((p) => ({ ...p, viewStudents: !p.viewStudents }))}
            />
          </label>
          <label className="cma-perm-row">
            <span>View certificates</span>
            <input
              type="checkbox"
              checked={permissions.viewCertificates}
              onChange={() => setPermissions((p) => ({ ...p, viewCertificates: !p.viewCertificates }))}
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