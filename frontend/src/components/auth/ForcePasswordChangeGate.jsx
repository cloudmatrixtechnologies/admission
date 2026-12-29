import React, { useState, useMemo } from "react";
import { accountSecurityApi } from "../../services/accountSecurityApi";
import "../modals/AdminAccountSecurityModal.css";

const RULES = [
  { id: "len", label: "At least 8 characters (max 72 bytes)", test: (p) => p.length >= 8 && new TextEncoder().encode(p).length <= 72 },
  { id: "upper", label: "One uppercase letter (A-Z)", test: (p) => /[A-Z]/.test(p) },
  { id: "lower", label: "One lowercase letter (a-z)", test: (p) => /[a-z]/.test(p) },
  { id: "num", label: "One number (0-9)", test: (p) => /[0-9]/.test(p) },
  { id: "special", label: "One special character (!@#$...)", test: (p) => /[^A-Za-z0-9]/.test(p) },
];

export default function ForcePasswordChangeGate({ user, onLogout, onPasswordChanged, children }) {
  const mustChange = Boolean(user?.mustChangePassword);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [show, setShow] = useState({ cur: false, next: false, conf: false });
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const ruleResults = useMemo(
    () => RULES.map((r) => ({ ...r, passed: r.test(newPassword) })),
    [newPassword]
  );
  const allPassed = ruleResults.every((r) => r.passed);

  if (!mustChange) {
    return children;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg("");

    const trimmedCurrent = currentPassword.trim();

    if (!trimmedCurrent) {
      setErrorMsg("Enter the temporary password you received.");
      return;
    }
    if (!allPassed) {
      setErrorMsg("New password must meet all security rules.");
      return;
    }
    if (newPassword === trimmedCurrent) {
      setErrorMsg("New password must be different from temporary password.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMsg("Passwords do not match.");
      return;
    }

    setSubmitting(true);
    try {
      await accountSecurityApi.changePassword({
        currentPassword: trimmedCurrent,
        newPassword,
        confirmPassword,
      });
      onPasswordChanged?.();
      await onLogout?.(); // force clean re-login with new password
    } catch (err) {
      setErrorMsg(err?.message || "Failed to set new password.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="aasm-backdrop" role="dialog" aria-modal="true" aria-labelledby="force-pw-title">
      <div className="aasm-card" onClick={(e) => e.stopPropagation()}>
        <div className="aasm-header">
          <h3 id="force-pw-title" className="aasm-title">
            Create Your Own Password
          </h3>
        </div>

        <p className="aasm-hint" style={{ marginBottom: 12 }}>
          Your account was created with a temporary password. Set your own password to access the portal.
        </p>

        {errorMsg && <div className="aasm-alert aasm-alert-error">{errorMsg}</div>}

        <form onSubmit={handleSubmit} className="aasm-form">
          <div className="aasm-field">
            <label className="aasm-label">Temporary Password</label>
            <div className="aasm-input-group">
              <input
                type={show.cur ? "text" : "password"}
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="Enter temporary password"
                className="aasm-input"
                required
              />
              <button type="button" className="aasm-toggle-btn" onClick={() => setShow((s) => ({ ...s, cur: !s.cur }))}>
                {show.cur ? "Hide" : "Show"}
              </button>
            </div>
          </div>

          <div className="aasm-field">
            <label className="aasm-label">New Password</label>
            <div className="aasm-input-group">
              <input
                type={show.next ? "text" : "password"}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Create your new password"
                className="aasm-input"
                required
              />
              <button type="button" className="aasm-toggle-btn" onClick={() => setShow((s) => ({ ...s, next: !s.next }))}>
                {show.next ? "Hide" : "Show"}
              </button>
            </div>

            <ul className="aasm-rules">
              {ruleResults.map((r) => (
                <li key={r.id} className={`aasm-rule ${r.passed ? "passed" : ""}`}>
                  <span>{r.passed ? "●" : "○"}</span>
                  <span>{r.label}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="aasm-field">
            <label className="aasm-label">Confirm New Password</label>
            <div className="aasm-input-group">
              <input
                type={show.conf ? "text" : "password"}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter new password"
                className="aasm-input"
                required
              />
              <button type="button" className="aasm-toggle-btn" onClick={() => setShow((s) => ({ ...s, conf: !s.conf }))}>
                {show.conf ? "Hide" : "Show"}
              </button>
            </div>
          </div>

          <div className="aasm-btn-row">
            <button type="button" className="aasm-btn-secondary" onClick={onLogout} disabled={submitting}>
              Logout
            </button>
            <button type="submit" className="aasm-btn-primary" disabled={submitting}>
              {submitting ? "Saving..." : "Set Password & Continue"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}