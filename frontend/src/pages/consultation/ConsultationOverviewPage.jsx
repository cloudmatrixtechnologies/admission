import React, { useEffect, useState } from "react";
import "./ConsultationOverview.css";
import { consultationApi } from "../../services/consultationApi";
import {
  CONSULTATION_LEADS_EVENT,
  loadConsultationLeads,
} from "./consultationLeadsStore";

const EMPTY_DASHBOARD_STATS = {
  consultationAccountCount: 0,
  totalAllocatedLeads: 0,
  pendingVerificationCount: 0,
  confirmedAdmissionCount: 0,
  collegeWiseLeads: [],
};

function getPillClass(label) {
  if (label === "Converted" || label === "Recommended") return "converted";
  if (label === "Pending") return "pending";
  if (label === "In Progress" || label === "In Counselling") return "progress";
  if (label === "Not Interested") return "not-interested";
  return "new";
}

function buildEnquiriesFromStore() {
  const synced = loadConsultationLeads();
  if (!Array.isArray(synced) || synced.length === 0) {
    return [];
  }

  return synced.slice(0, 5).map((lead, idx) => {
    const statusLabel =
      lead.status === "Recommended"
        ? "Converted"
        : lead.status === "In Counselling"
        ? "In Progress"
        : lead.status || "Pending";

    const resolvedCollege =
      lead.recommendedCollege && lead.recommendedCollege !== "-"
        ? lead.recommendedCollege
        : lead.college || "Not Specified";

    return {
      id: lead.id || `lead-${idx}`,
      name: lead.name || "—",
      interestedCollege: resolvedCollege,
      course: lead.stream || "—",
      status: statusLabel,
      marks: lead.marks || "—",
      nextFollowUp: lead.nextFollowUp || "—",
      notes: lead.notes || "—",
      timeAgo: lead.timeAgo || "—",
    };
  });
}

export default function ConsultationOverviewPage({ onNavigateMenu }) {
  const [dashboardStats, setDashboardStats] = useState(EMPTY_DASHBOARD_STATS);
  const [enquiries, setEnquiries] = useState(buildEnquiriesFromStore);
  const [selectedLead, setSelectedLead] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let isMounted = true;

    const fetchDashboardStats = async () => {
      setLoading(true);
      setError("");
      try {
        const result = await consultationApi.getDashboard();
        const data = result?.data ?? result;
        if (!isMounted || !data) return;

        setDashboardStats({
          consultationAccountCount: data.consultationAccountCount ?? 0,
          totalAllocatedLeads: data.totalAllocatedLeads ?? 0,
          pendingVerificationCount: data.pendingVerificationCount ?? 0,
          confirmedAdmissionCount: data.confirmedAdmissionCount ?? 0,
          collegeWiseLeads: Array.isArray(data.collegeWiseLeads)
            ? data.collegeWiseLeads
            : [],
        });

        if (Array.isArray(data.recentEnquiries)) {
          setEnquiries(data.recentEnquiries);
        }
      } catch (err) {
        if (isMounted) {
          setError(err?.message || "Failed to load consultation dashboard.");
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    fetchDashboardStats();

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    const sync = () => setEnquiries(buildEnquiriesFromStore());
    sync();
    window.addEventListener("storage", sync);
    window.addEventListener(CONSULTATION_LEADS_EVENT, sync);
    return () => {
      window.removeEventListener("storage", sync);
      window.removeEventListener(CONSULTATION_LEADS_EVENT, sync);
    };
  }, []);

  return (
    <div className="cov-page">
      {error && (
        <p style={{ color: "#dc2626", marginBottom: "12px" }}>{error}</p>
      )}

      {/* 4 Metric Cards - Backend variable names matched */}
      <div className="cov-metrics-grid">
        <div className="cov-metric-card">
          <div className="cov-metric-icon blue">👥</div>
          <div>
            <p className="cov-metric-label">Total Leads</p>
            <h3 className="cov-metric-val blue">
              {loading ? "—" : dashboardStats.totalAllocatedLeads}
            </h3>
          </div>
        </div>

        <div className="cov-metric-card">
          <div className="cov-metric-icon green">👤+</div>
          <div>
            <p className="cov-metric-label">Member Accounts</p>
            <h3 className="cov-metric-val green">
              {loading ? "—" : dashboardStats.consultationAccountCount}
            </h3>
          </div>
        </div>

        <div className="cov-metric-card">
          <div className="cov-metric-icon amber">🕒</div>
          <div>
            <p className="cov-metric-label">Pending Verification</p>
            <h3 className="cov-metric-val amber">
              {loading ? "—" : dashboardStats.pendingVerificationCount}
            </h3>
          </div>
        </div>

        <div className="cov-metric-card">
          <div className="cov-metric-icon emerald">✓</div>
          <div>
            <p className="cov-metric-label">Converted Admissions</p>
            <h3 className="cov-metric-val emerald">
              {loading ? "—" : dashboardStats.confirmedAdmissionCount}
            </h3>
          </div>
        </div>
      </div>

      {/* Recent Student Enquiries Table */}
      <div className="cov-card">
        <div className="cov-card-header">
          <h2 className="cov-card-title">Recent Student Enquiries</h2>
          {typeof onNavigateMenu === "function" && (
            <button
              type="button"
              onClick={() => onNavigateMenu("c-all-leads")}
              className="cov-view-all-btn"
            >
              View All →
            </button>
          )}
        </div>

        <div className="cov-table-wrap">
          <table className="cov-table">
            <thead>
              <tr>
                <th>Lead ID</th>
                <th>Interested College</th>
                <th>Course</th>
                <th>Status</th>
                <th>View</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="5" style={{ textAlign: "center" }}>
                    Loading enquiries...
                  </td>
                </tr>
              ) : enquiries.length === 0 ? (
                <tr>
                  <td colSpan="5" style={{ textAlign: "center" }}>
                    No student enquiries found.
                  </td>
                </tr>
              ) : (
                enquiries.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <span className="cov-lead-id-text">{item.id}</span>
                      <span className="cov-student-sub">{item.name}</span>
                    </td>
                    <td>{item.interestedCollege}</td>
                    <td>{item.course}</td>
                    <td>
                      <span className={`cov-pill ${getPillClass(item.status)}`}>
                        {item.status}
                      </span>
                    </td>
                    <td>
                      <button
                        type="button"
                        onClick={() => setSelectedLead(item)}
                        className="cov-view-btn"
                      >
                        View
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Full Details Modal when View is clicked */}
      {selectedLead && (
        <div
          className="cov-modal-backdrop"
          onClick={() => setSelectedLead(null)}
        >
          <div
            className="cov-modal-card"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="cov-modal-header">
              <div>
                <h3 className="cov-modal-title">
                  {selectedLead.name} ({selectedLead.id})
                </h3>
                <p className="cov-modal-sub">
                  Enquiry &amp; Counselling Details • {selectedLead.timeAgo}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedLead(null)}
                className="cov-close-icon-btn"
              >
                ✕
              </button>
            </div>

            <div className="cov-detail-grid">
              <div className="cov-detail-box">
                <span className="cov-detail-label">Lead ID</span>
                <span className="cov-detail-value">{selectedLead.id}</span>
              </div>
              <div className="cov-detail-box">
                <span className="cov-detail-label">Student Name</span>
                <span className="cov-detail-value">{selectedLead.name}</span>
              </div>
              <div className="cov-detail-box">
                <span className="cov-detail-label">Interested College</span>
                <span className="cov-detail-value">
                  {selectedLead.interestedCollege}
                </span>
              </div>
              <div className="cov-detail-box">
                <span className="cov-detail-label">Course</span>
                <span className="cov-detail-value">{selectedLead.course}</span>
              </div>
              <div className="cov-detail-box">
                <span className="cov-detail-label">Status</span>
                <span className="cov-detail-value">{selectedLead.status}</span>
              </div>
              <div className="cov-detail-box">
                <span className="cov-detail-label">10th / 12th Marks</span>
                <span className="cov-detail-value">{selectedLead.marks}</span>
              </div>
              <div className="cov-detail-box">
                <span className="cov-detail-label">Next Follow-up</span>
                <span className="cov-detail-value">
                  {selectedLead.nextFollowUp}
                </span>
              </div>
              <div className="cov-detail-box">
                <span className="cov-detail-label">Remarks</span>
                <span className="cov-detail-value">{selectedLead.notes}</span>
              </div>
            </div>

            <div className="cov-modal-footer">
              <button
                type="button"
                onClick={() => setSelectedLead(null)}
                className="cov-view-btn"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Consultation Data Privacy Banner */}
      <div className="cov-privacy-banner">
        <div className="cov-privacy-icon">🛡️</div>
        <div>
          <p className="cov-privacy-title">Consultation Data Privacy Active</p>
          <p className="cov-privacy-desc">
            Student contact details are masked and secured as per privacy policy.
          </p>
        </div>
      </div>
    </div>
  );
}