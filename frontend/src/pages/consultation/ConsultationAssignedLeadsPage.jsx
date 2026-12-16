import React, { useEffect, useState } from "react";
import "./ConsultationAssignedLeads.css";
import {
  CONSULTATION_LEADS_EVENT,
  getConsultationStatusClass,
  loadConsultationLeads,
  saveConsultationLeads,
} from "./consultationLeadsStore";

export default function ConsultationAssignedLeadsPage() {
  const [leads, setLeads] = useState(loadConsultationLeads);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [editingLead, setEditingLead] = useState(null);
  const [collegeInput, setCollegeInput] = useState("");
  const [statusInput, setStatusInput] = useState("In Counselling");
  const [notesInput, setNotesInput] = useState("");

  useEffect(() => {
    const sync = () => setLeads(loadConsultationLeads());
    sync();
    window.addEventListener("storage", sync);
    window.addEventListener(CONSULTATION_LEADS_EVENT, sync);
    return () => {
      window.removeEventListener("storage", sync);
      window.removeEventListener(CONSULTATION_LEADS_EVENT, sync);
    };
  }, []);

  const assignedLeads = leads.filter((l) => l.assignedByManager);

  const openEditor = (lead) => {
    setEditingLead(lead);
    setCollegeInput(
      lead.recommendedCollege && lead.recommendedCollege !== "-"
        ? lead.recommendedCollege
        : ""
    );
    setStatusInput(lead.status || "In Counselling");
    setNotesInput(lead.notes || "");
  };

  const handleSave = (e) => {
    e.preventDefault();
    if (!editingLead) return;

    const updated = leads.map((item) =>
      item.id === editingLead.id
        ? {
            ...item,
            recommendedCollege:
              collegeInput.trim() || item.recommendedCollege || "-",
            status: statusInput,
            notes: notesInput.trim(),
          }
        : item
    );
    setLeads(updated);
    saveConsultationLeads(updated);
    setEditingLead(null);
  };

  const filtered = assignedLeads.filter((lead) => {
    const q = searchTerm.trim().toLowerCase();
    const matchesSearch =
      !q ||
      lead.id.toLowerCase().includes(q) ||
      lead.name.toLowerCase().includes(q) ||
      lead.stream.toLowerCase().includes(q) ||
      (lead.recommendedCollege || "").toLowerCase().includes(q);
    const matchesStatus = statusFilter === "All" || lead.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="cas-stack">
      <div className="cas-card">
        <div className="cas-filter-row">
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search manager-assigned leads..."
            className="cas-search-input"
          />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="cas-select"
          >
            <option value="All">All Status</option>
            <option value="Pending">Pending</option>
            <option value="In Counselling">In Counselling</option>
            <option value="Recommended">Recommended</option>
            <option value="Not Interested">Not Interested</option>
          </select>
        </div>
      </div>

      <div className="cas-card">
        <h2 className="cas-card-title">Assigned Leads ({filtered.length})</h2>
        <div className="cas-table-wrap">
          <table className="cas-table">
            <thead>
              <tr>
                <th>Lead ID</th>
                <th>Student Name</th>
                <th>Preferred Stream</th>
                <th>Recommended College</th>
                <th>10th / 12th</th>
                <th>Next Follow-up</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan="8" style={{ textAlign: "center", padding: "22px" }}>
                    No manager-assigned leads found.
                  </td>
                </tr>
              ) : (
                filtered.map((lead) => (
                  <tr key={lead.id}>
                    <td><strong>{lead.id}</strong></td>
                    <td><strong>{lead.name}</strong></td>
                    <td>{lead.stream}</td>
                    <td>{lead.recommendedCollege || "-"}</td>
                    <td>{lead.marks}</td>
                    <td>{lead.nextFollowUp || "-"}</td>
                    <td>
                      <span className={`cas-badge ${getConsultationStatusClass(lead.status)}`}>
                        {lead.status}
                      </span>
                    </td>
                    <td>
                      <button
                        type="button"
                        onClick={() => openEditor(lead)}
                        className="cas-action-btn"
                      >
                        Counsel
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {editingLead && (
          <form onSubmit={handleSave} className="cas-counsel-box">
            <div>
              <label className="cas-field-label">
                Recommended College ({editingLead.name})
              </label>
              <input
                type="text"
                value={collegeInput}
                onChange={(e) => setCollegeInput(e.target.value)}
                placeholder="Enter recommended college"
                className="cas-search-input"
                style={{ width: "100%", boxSizing: "border-box" }}
              />
            </div>

            <div>
              <label className="cas-field-label">Guidance Status</label>
              <select
                value={statusInput}
                onChange={(e) => setStatusInput(e.target.value)}
                className="cas-select"
                style={{ width: "100%", boxSizing: "border-box" }}
              >
                <option value="Pending">Pending</option>
                <option value="In Counselling">In Counselling</option>
                <option value="Recommended">Recommended</option>
                <option value="Not Interested">Not Interested</option>
              </select>
            </div>

            <div>
              <label className="cas-field-label">Notes</label>
              <input
                type="text"
                value={notesInput}
                onChange={(e) => setNotesInput(e.target.value)}
                placeholder="Guidance remarks"
                className="cas-search-input"
                style={{ width: "100%", boxSizing: "border-box" }}
              />
            </div>

            <div style={{ display: "flex", gap: "8px" }}>
              <button type="submit" className="cas-primary-btn">Save</button>
              <button
                type="button"
                onClick={() => setEditingLead(null)}
                className="cas-action-btn"
              >
                Cancel
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}