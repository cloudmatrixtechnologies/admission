import React, { useEffect, useState } from "react";
import "./ConsultationOverview.css";
import {
  CONSULTATION_LEADS_EVENT,
  loadConsultationLeads,
} from "./consultationLeadsStore";

const INITIAL_ENQUIRIES = [
  {
    id: "AP-2001",
    name: "Arun Kumar",
    interestedCollege: "ABC Engineering College",
    course: "B.E. CSE / AI & DS",
    status: "Converted",
    marks: "85% / 88%",
    nextFollowUp: "2026-11-29",
    notes: "Guided on stream & college options",
    timeAgo: "10 mins ago",
  },
  {
    id: "AP-2002",
    name: "Priya S",
    interestedCollege: "XYZ Arts & Science College",
    course: "B.Sc. Computer Science",
    status: "Converted",
    marks: "78% / 82%",
    nextFollowUp: "2026-11-28",
    notes: "Counselling completed",
    timeAgo: "25 mins ago",
  },
  {
    id: "AP-2003",
    name: "Vignesh R",
    interestedCollege: "ABC Engineering College",
    course: "B.E. ECE",
    status: "Converted",
    marks: "92% / 90%",
    nextFollowUp: "2026-11-30",
    notes: "Shortlisted for admission",
    timeAgo: "42 mins ago",
  },
  {
    id: "AP-2004",
    name: "Kavya M",
    interestedCollege: "LMN Engineering College",
    course: "B.Tech IT",
    status: "Converted",
    marks: "88% / 91%",
    nextFollowUp: "2026-11-29",
    notes: "Recommended to Manager",
    timeAgo: "1 hour ago",
  },
  {
    id: "AP-2005",
    name: "Dinesh K",
    interestedCollege: "PQR Polytechnic College",
    course: "Diploma (Mechanical)",
    status: "Converted",
    marks: "80% / -",
    nextFollowUp: "-",
    notes: "Polytechnic guidance shared",
    timeAgo: "1 hour ago",
  },
];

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
    return INITIAL_ENQUIRIES;
  }

  const mapped = synced.slice(0, 5).map((lead, idx) => {
    const statusLabel =
      lead.status === "Recommended"
        ? "Converted"
        : lead.status === "In Counselling"
        ? "In Progress"
        : lead.status || "Converted";

    const resolvedCollege =
      lead.recommendedCollege && lead.recommendedCollege !== "-"
        ? lead.recommendedCollege
        : lead.college || INITIAL_ENQUIRIES[idx]?.interestedCollege || "Not Specified";

    return {
      id: lead.id || `AP-${2001 + idx}`,
      name: lead.name || "Student",
      interestedCollege: resolvedCollege,
      course: lead.stream || "General Stream",
      status: statusLabel,
      marks: lead.marks || "-",
      nextFollowUp: lead.nextFollowUp || "-",
      notes: lead.notes || "No remarks added",
      timeAgo: INITIAL_ENQUIRIES[idx]?.timeAgo || "Just now",
    };
  });

  return mapped.length > 0 ? mapped : INITIAL_ENQUIRIES;
}

export default function ConsultationOverviewPage({ onNavigateMenu }) {
  const [enquiries, setEnquiries] = useState(buildEnquiriesFromStore);
  const [selectedLead, setSelectedLead] = useState(null);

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
      {/* 4 Metric Cards */}
      <div className="cov-metrics-grid">
        <div className="cov-metric-card">
          <div className="cov-metric-icon blue">👥</div>
          <div>
            <p className="cov-metric-label">Total Leads</p>
            <h3 className="cov-metric-val blue">256</h3>
          </div>
        </div>

        <div className="cov-metric-card">
          <div className="cov-metric-icon green">👤+</div>
          <div>
            <p className="cov-metric-label">New Leads</p>
            <h3 className="cov-metric-val green">48</h3>
          </div>
        </div>

        <div className="cov-metric-card">
          <div className="cov-metric-icon amber">🕒</div>
          <div>
            <p className="cov-metric-label">Pending Verification</p>
            <h3 className="cov-metric-val amber">27</h3>
          </div>
        </div>

        <div className="cov-metric-card">
          <div className="cov-metric-icon emerald">✓</div>
          <div>
            <p className="cov-metric-label">Converted Admissions</p>
            <h3 className="cov-metric-val emerald">19</h3>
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
              {enquiries.map((item) => (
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
              ))}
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