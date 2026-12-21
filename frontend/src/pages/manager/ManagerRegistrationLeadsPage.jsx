import React from "react";
import "./ManagerRegistrationLeads.css";
import RegistrationLeadsPage from "../superadmin/RegistrationLeadsPage";

export default function ManagerRegistrationLeadsPage() {
  return (
    <section className="mrl-wrapper" aria-label="Manager Registration Leads">
      <div className="mrl-banner">
        <div>
          <h2 className="mrl-banner-title">Manager Admin • Registration Leads</h2>
          <p className="mrl-banner-sub">
            Review registered student profiles and parent/family details
          </p>
        </div>
        <span className="mrl-role-badge">Manager Admin</span>
      </div>

      <div className="mrl-content-card">
        <RegistrationLeadsPage currentUserRole="Manager Admin" />
      </div>
    </section>
  );
}