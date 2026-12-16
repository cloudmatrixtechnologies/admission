import React from "react";

export default function RejectedReRequestPage({
  rejectedLeads = [],
  onBackToLeads,
  onReRequestStudent,
  onViewStudent,
}) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "10px" }}>
        <div>
          <h2 style={{ margin: 0, fontSize: "20px", fontWeight: 900, color: "#0f172a" }}>
            Rejected Leads — Re-request ({rejectedLeads.length})
          </h2>
          <p style={{ margin: "4px 0 0 0", fontSize: "12.5px", color: "#64748b" }}>
            Review rejected applications and send a re-request if needed.
          </p>
        </div>

        <button
          type="button"
          onClick={onBackToLeads}
          style={{
            padding: "8px 14px",
            borderRadius: "10px",
            border: "1px solid #cbd5e1",
            backgroundColor: "#ffffff",
            color: "#0f172a",
            fontSize: "12.5px",
            fontWeight: 700,
            cursor: "pointer",
          }}
        >
          ← Back to Leads
        </button>
      </div>

      <div style={{ backgroundColor: "#ffffff", border: "1px solid #e2e8f0", borderRadius: "16px", padding: "18px 20px" }}>
        {rejectedLeads.length === 0 ? (
          <p style={{ margin: 0, fontSize: "13px", color: "#64748b" }}>
            No rejected leads available right now.
          </p>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            {rejectedLeads.map((st) => (
              <div
                key={st.studentId}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: "12px",
                  flexWrap: "wrap",
                  padding: "12px 14px",
                  borderRadius: "12px",
                  border: "1px solid #e2e8f0",
                  backgroundColor: "#f8fafc",
                }}
              >
                <div>
                  <strong>{st.name}</strong> ({st.studentId}) — {st.interestedCoursePrimary}
                </div>
                <div style={{ display: "flex", gap: "8px" }}>
                  {typeof onViewStudent === "function" && (
                    <button
                      type="button"
                      onClick={() => onViewStudent(st)}
                      style={{
                        padding: "6px 12px",
                        borderRadius: "8px",
                        border: "1px solid #cbd5e1",
                        backgroundColor: "#ffffff",
                        fontSize: "12px",
                        fontWeight: 700,
                        cursor: "pointer",
                      }}
                    >
                      View
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onReRequestStudent(st.studentId)}
                    style={{
                      padding: "6px 12px",
                      borderRadius: "8px",
                      border: "none",
                      backgroundColor: st.reRequested ? "#16a34a" : "#2563eb",
                      color: "#ffffff",
                      fontSize: "12px",
                      fontWeight: 700,
                      cursor: "pointer",
                    }}
                  >
                    {st.reRequested ? "Re-requested ✓" : "Re-request"}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}