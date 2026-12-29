import React, { useState, useMemo } from "react";
import { request } from "../../services/apiClient";
import "./AdminAccountSecurityModal.css";

const PASSWORD_RULES = [
  {
    id: "len",
    label: "At least 8 characters (max 72 bytes)",
    test: (pw) => pw.length >= 8 && new TextEncoder().encode(pw).length <= 72,
  },
  {
    id: "upper",
    label: "One uppercase letter (A-Z)",
    test: (pw) => /[A-Z]/.test(pw),
  },
  {
    id: "lower",
    label: "One lowercase letter (a-z)",
    test: (pw) => /[a-z]/.test(pw),
  },
  {
    id: "num",
    label: "One number (0-9)",
    test: (pw) => /[0-9]/.test(pw),
  },
  {
    id: "special",
    label: "One special character (!@#$...)",
    test: (pw) => /[^A-Za-z0-9]/.test(pw),
  },
];

export default function AdminAccountSecurityModal({
  mode = "mobile",
  user,
  onClose,
  onMobileUpdated,
  onPasswordChangedLogout,
}) {
  const [mobileStep, setMobileStep] = useState(1);
  const [countryCode, setCountryCode] = useState(user?.mobileCountry || "IN");
  const [newMobileNumber, setNewMobileNumber] = useState("");
  const [otp, setOtp] = useState("");
  const [mobileVerifyPassword, setMobileVerifyPassword] = useState("");

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showFields, setShowFields] = useState({
    current: false,
    next: false,
    confirm: false,
  });

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [infoMsg, setInfoMsg] = useState("");

  const currentMobileDisplay = useMemo(() => {
    const cc = user?.mobileCountry || "IN";
    const num = user?.mobileNumber || user?.mobile || "—";
    return `${cc} +91${String(num).replace(/^\+?91/, "")}`;
  }, [user]);

  const ruleResults = useMemo(
    () => PASSWORD_RULES.map((r) => ({ ...r, passed: r.test(newPassword) })),
    [newPassword]
  );
  const allPasswordRulesPassed = ruleResults.every((r) => r.passed);

  const handleSendOtp = async (e) => {
    e.preventDefault();
    setErrorMsg("");
    setInfoMsg("");

    const cleanCode = countryCode.trim().toUpperCase();
    const cleanPhone = newMobileNumber.replace(/\D/g, "");

    if (!/^[A-Z]{2}$/.test(cleanCode)) {
      setErrorMsg("Enter a valid 2-letter ISO country code (e.g. IN).");
      return;
    }
    if (cleanPhone.length < 10) {
      setErrorMsg("Enter a valid mobile number.");
      return;
    }

    setSubmitting(true);
    try {
      await request("/auth/change-mobile/send-otp", {
        method: "POST",
        body: { countryCode: cleanCode, newMobileNumber: cleanPhone },
      });
      setInfoMsg(`6-digit OTP sent to ${cleanCode} ${cleanPhone}.`);
      setMobileStep(2);
    } catch (err) {
      setErrorMsg(err?.message || "Failed to send OTP.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyOtpAndUpdateMobile = async (e) => {
    e.preventDefault();
    setErrorMsg("");

    if (otp.trim().length !== 6) {
      setErrorMsg("Enter the 6-digit OTP.");
      return;
    }

    setSubmitting(true);
    try {
      const cleanCode = countryCode.trim().toUpperCase();
      const cleanPhone = newMobileNumber.replace(/\D/g, "");
      await request("/auth/change-mobile/verify", {
        method: "POST",
        body: {
          countryCode: cleanCode,
          newMobileNumber: cleanPhone,
          otp: otp.trim(),
          ...(mobileVerifyPassword ? { currentPassword: mobileVerifyPassword } : {}),
        },
      });
      onMobileUpdated?.({ mobileCountry: cleanCode, mobileNumber: cleanPhone });
      onClose?.();
    } catch (err) {
      setErrorMsg(err?.message || "OTP verification failed.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdatePassword = async (e) => {
    e.preventDefault();
    setErrorMsg("");

    const trimmedCurrent = currentPassword.trim();

    if (!trimmedCurrent) {
      setErrorMsg("Current password is required.");
      return;
    }
    if (!allPasswordRulesPassed) {
      setErrorMsg("New password must satisfy all checklist requirements.");
      return;
    }
    if (newPassword === trimmedCurrent) {
      setErrorMsg("New password must be different from current password.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMsg("New password and Confirm password do not match.");
      return;
    }

    setSubmitting(true);
    try {
      await request("/auth/change-password", {
        method: "POST",
        body: {
          currentPassword: trimmedCurrent,
          newPassword,
          confirmPassword,
        },
      });
      onClose?.();
      await onPasswordChangedLogout?.();
    } catch (err) {
      setErrorMsg(err?.message || "Failed to update password.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="aasm-backdrop" onClick={onClose}>
      <div className="aasm-card" onClick={(e) => e.stopPropagation()}>
        <div className="aasm-header">
          <h3 className="aasm-title">
            {mode === "mobile" ? "Change Admin Mobile" : "Change Password"}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="aasm-close-btn"
            aria-label="Close modal"
          >
            ✕
          </button>
        </div>

        {errorMsg && (
          <div className="aasm-alert aasm-alert-error">{errorMsg}</div>
        )}
        {infoMsg && (
          <div className="aasm-alert aasm-alert-info">{infoMsg}</div>
        )}

        {mode === "mobile" ? (
          <div>
            <div className="aasm-current-box">
              <div className="aasm-current-label">Current Registered Mobile</div>
              <div className="aasm-current-val">{currentMobileDisplay}</div>
            </div>

            <div className="aasm-steps">
              <div className={`aasm-step ${mobileStep === 1 ? "active" : ""}`}>
                1. New Number
              </div>
              <div className={`aasm-step ${mobileStep === 2 ? "active" : ""}`}>
                2. Verify OTP
              </div>
              <div className={`aasm-step ${mobileStep === 3 ? "active" : ""}`}>
                3. Password
              </div>
            </div>

            {mobileStep === 1 ? (
              <form onSubmit={handleSendOtp} className="aasm-form">
                <div className="aasm-field">
                  <label className="aasm-label">Country Code (ISO 2-letter)</label>
                  <input
                    type="text"
                    maxLength={2}
                    value={countryCode}
                    onChange={(e) => setCountryCode(e.target.value.toUpperCase())}
                    className="aasm-input"
                    required
                  />
                </div>

                <div className="aasm-field">
                  <label className="aasm-label">New Mobile Number</label>
                  <input
                    type="tel"
                    value={newMobileNumber}
                    onChange={(e) => setNewMobileNumber(e.target.value)}
                    placeholder="Enter new mobile number"
                    className="aasm-input"
                    required
                  />
                  <p className="aasm-hint">
                    A 6-digit OTP will be sent to your new mobile number to verify ownership.
                  </p>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="aasm-btn-primary"
                >
                  {submitting ? "Sending OTP..." : "Send OTP"}
                </button>
              </form>
            ) : (
              <form onSubmit={handleVerifyOtpAndUpdateMobile} className="aasm-form">
                <div className="aasm-field">
                  <label className="aasm-label">6-Digit OTP</label>
                  <input
                    type="text"
                    maxLength={6}
                    value={otp}
                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                    placeholder="Enter 6-digit OTP"
                    className="aasm-input"
                    required
                  />
                </div>

                <div className="aasm-field">
                  <label className="aasm-label">
                    Current Password (optional verification)
                  </label>
                  <input
                    type="password"
                    value={mobileVerifyPassword}
                    onChange={(e) => setMobileVerifyPassword(e.target.value)}
                    placeholder="Enter current password"
                    className="aasm-input"
                  />
                </div>

                <div className="aasm-btn-row">
                  <button
                    type="button"
                    onClick={() => setMobileStep(1)}
                    className="aasm-btn-secondary"
                  >
                    Back
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="aasm-btn-primary"
                  >
                    {submitting ? "Verifying..." : "Verify & Update Mobile"}
                  </button>
                </div>
              </form>
            )}
          </div>
        ) : (
          <form onSubmit={handleUpdatePassword} className="aasm-form">
            <div className="aasm-field">
              <label className="aasm-label">Current Password</label>
              <div className="aasm-input-group">
                <input
                  type={showFields.current ? "text" : "password"}
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="Enter current password"
                  className="aasm-input"
                  required
                />
                <button
                  type="button"
                  onClick={() =>
                    setShowFields((s) => ({ ...s, current: !s.current }))
                  }
                  className="aasm-toggle-btn"
                >
                  {showFields.current ? "Hide" : "Show"}
                </button>
              </div>
            </div>

            <div className="aasm-field">
              <label className="aasm-label">New Password</label>
              <div className="aasm-input-group">
                <input
                  type={showFields.next ? "text" : "password"}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Enter new strong password"
                  className="aasm-input"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowFields((s) => ({ ...s, next: !s.next }))}
                  className="aasm-toggle-btn"
                >
                  {showFields.next ? "Hide" : "Show"}
                </button>
              </div>

              <ul className="aasm-rules">
                {ruleResults.map((rule) => (
                  <li
                    key={rule.id}
                    className={`aasm-rule ${rule.passed ? "passed" : ""}`}
                  >
                    <span>{rule.passed ? "●" : "○"}</span>
                    <span>{rule.label}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="aasm-field">
              <label className="aasm-label">Confirm New Password</label>
              <div className="aasm-input-group">
                <input
                  type={showFields.confirm ? "text" : "password"}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter new password"
                  className="aasm-input"
                  required
                />
                <button
                  type="button"
                  onClick={() =>
                    setShowFields((s) => ({ ...s, confirm: !s.confirm }))
                  }
                  className="aasm-toggle-btn"
                >
                  {showFields.confirm ? "Hide" : "Show"}
                </button>
              </div>
            </div>

            <p className="aasm-hint">
              For your security, changing your password will sign out active sessions and ask you to log in again.
            </p>

            <button
              type="submit"
              disabled={submitting}
              className="aasm-btn-primary"
            >
              {submitting ? "Updating..." : "Update Password"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}