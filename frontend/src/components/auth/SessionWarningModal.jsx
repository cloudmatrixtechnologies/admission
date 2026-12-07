import React from "react";

export default function SessionWarningModal({
  isOpen,
  isContinuing,
  onContinue,
  onLogout,
}) {
  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="session-warning-title"
      style={{
        position: "fixed",
        inset: 0,
        backgroundColor: "rgba(2, 19, 56, 0.65)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 9999,
        padding: "16px",
      }}
    >
      <div
        style={{
          backgroundColor: "#ffffff",
          color: "#0f172a",
          borderRadius: "12px",
          padding: "24px",
          maxWidth: "400px",
          width: "100%",
          boxShadow: "0 20px 40px rgba(0, 0, 0, 0.25)",
        }}
      >
        <h3 id="session-warning-title" style={{ margin: "0 0 8px 0", fontSize: "18px" }}>
          Session expiring soon
        </h3>
        <p style={{ margin: "0 0 20px 0", fontSize: "14px", color: "#475569", lineHeight: 1.5 }}>
          Your session is about to expire due to inactivity. Would you like to continue working?
        </p>
        <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px" }}>
          <button
            type="button"
            onClick={onLogout}
            disabled={isContinuing}
            style={{
              padding: "8px 14px",
              borderRadius: "8px",
              border: "1px solid #cbd5e1",
              background: "#ffffff",
              color: "#334155",
              cursor: "pointer",
            }}
          >
            Log out
          </button>
          <button
            type="button"
            onClick={onContinue}
            disabled={isContinuing}
            style={{
              padding: "8px 16px",
              borderRadius: "8px",
              border: "none",
              background: "#1d4ed8",
              color: "#ffffff",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            {isContinuing ? "Continuing..." : "Continue session"}
          </button>
        </div>
      </div>
    </div>
  );
}