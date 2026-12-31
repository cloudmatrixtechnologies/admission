import React, { useEffect, useState } from "react";
import { collegeApi } from "../../services/collegeApi";

export default function CollegeRequestsPage() {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [msg, setMsg] = useState("");

  const loadRequests = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await collegeApi.getPendingRequests();
      setRequests(Array.isArray(res?.data) ? res.data : []);
    } catch (err) {
      setError(err?.message || "Failed to load college requests.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRequests();
  }, []);

  const handleApprove = async (collegeId) => {
    setError("");
    setMsg("");
    try {
      await collegeApi.approveCollege(collegeId);
      setMsg("College approved and published to home page.");
      loadRequests();
    } catch (err) {
      setError(err?.message || "Failed to approve college.");
    }
  };

  const handleReject = async (collegeId) => {
    const reason = window.prompt("Enter rejection reason:");
    if (!reason || !reason.trim()) return;

    setError("");
    setMsg("");
    try {
      await collegeApi.rejectCollege(collegeId, reason.trim());
      setMsg("College rejected.");
      loadRequests();
    } catch (err) {
      setError(err?.message || "Failed to reject college.");
    }
  };

  return (
    <div style={{ padding: "20px" }}>
      <h2>Pending College Approvals</h2>
      {error && <p style={{ color: "red" }}>{error}</p>}
      {msg && <p style={{ color: "green" }}>{msg}</p>}

      {loading ? (
        <p>Loading requests...</p>
      ) : requests.length === 0 ? (
        <p>No pending college requests.</p>
      ) : (
        <table style={{ width: "100%", borderCollapse: "collapse", marginTop: "12px" }}>
          <thead>
            <tr style={{ textAlign: "left", borderBottom: "1px solid #e2e8f0" }}>
              <th style={{ padding: "10px" }}>College Name</th>
              <th style={{ padding: "10px" }}>Category</th>
              <th style={{ padding: "10px" }}>District</th>
              <th style={{ padding: "10px" }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {requests.map((college) => (
              <tr key={college._id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                <td style={{ padding: "10px" }}>{college.collegeName}</td>
                <td style={{ padding: "10px" }}>{college.category}</td>
                <td style={{ padding: "10px" }}>{college.district}</td>
                <td style={{ padding: "10px", display: "flex", gap: "8px" }}>
                  <button
                    type="button"
                    onClick={() => handleApprove(college._id)}
                    style={{ background: "#16a34a", color: "#fff", border: "none", padding: "6px 12px", borderRadius: "6px", cursor: "pointer" }}
                  >
                    Approve
                  </button>
                  <button
                    type="button"
                    onClick={() => handleReject(college._id)}
                    style={{ background: "#dc2626", color: "#fff", border: "none", padding: "6px 12px", borderRadius: "6px", cursor: "pointer" }}
                  >
                    Reject
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}