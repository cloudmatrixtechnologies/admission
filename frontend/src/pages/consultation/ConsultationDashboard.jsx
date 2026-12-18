import React, { useState } from "react";
import "./ConsultationDashboard.css";
import ConsultationOverviewPage from "./ConsultationOverviewPage";
import ConsultationLeadsPage from "./ConsultationLeadsPage";
import ConsultationMemberAccountsPage from "./ConsultationMemberAccountsPage";

export default function ConsultationDashboard({ onLogout }) {
  const [activeMenu, setActiveMenu] = useState("c-dashboard");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const menuItems = [
    { id: "c-dashboard", label: "Dashboard" },
    { id: "c-all-leads", label: "All Leads" },
    { id: "c-member", label: "Member Accounts" },
  ];

  const currentMenuLabel =
    menuItems.find((m) => m.id === activeMenu)?.label || "Dashboard";

  return (
    <div className="cad-container">
      {sidebarOpen && (
        <div
          className="cad-backdrop"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside className={`cad-sidebar ${sidebarOpen ? "mobile-open" : ""}`}>
        <div>
          <div className="cad-sidebar-header">
            <div className="cad-logo-badge">
              <img
                src="/brand_logo.png"
                alt="Admizan Logo"
                className="cad-logo-img"
              />
            </div>
            <div className="cad-brand-text">
              <h2 className="cad-sidebar-title">Admizan Panel</h2>
              <p className="cad-sidebar-sub">Consultation Admin</p>
            </div>
          </div>

          <p className="cad-menu-label">MAIN MENU</p>
          <nav className="cad-nav">
            {menuItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveMenu(item.id);
                  setSidebarOpen(false);
                }}
                className={`cad-nav-btn ${activeMenu === item.id ? "active" : ""}`}
              >
                {item.label}
              </button>
            ))}
          </nav>
        </div>

        <div className="cad-role-card">
          <p className="cad-role-title">Consultation Admin Access</p>
          <p className="cad-role-desc">
            Receives leads assigned by Manager Admin and records guidance outcomes.
          </p>
        </div>
      </aside>

      <div className="cad-main">
        <header className="cad-header">
          <button
            type="button"
            className="cad-mobile-toggle-btn"
            onClick={() => setSidebarOpen((prev) => !prev)}
            aria-label="Toggle Menu"
          >
            ☰
          </button>

          <div className="cad-profile-pill">
            <div className="cad-profile-avatar">CA</div>
            <div>
              <p className="cad-profile-name">Consultation Admin</p>
              <p className="cad-profile-role">Student Counsellor</p>
            </div>
          </div>

          <button type="button" onClick={onLogout} className="cad-logout-btn">
            Logout
          </button>
        </header>

        <main className="cad-body">
          <div>
            <h1 className="cad-title">{currentMenuLabel}</h1>
            <p className="cad-breadcrumb">
              Admizan Panel / Consultation Admin / {currentMenuLabel}
            </p>
          </div>

          {activeMenu === "c-dashboard" && (
            <ConsultationOverviewPage onNavigateMenu={setActiveMenu} />
          )}
          {activeMenu === "c-all-leads" && <ConsultationLeadsPage />}
          {activeMenu === "c-member" && <ConsultationMemberAccountsPage />}

          {activeMenu !== "c-dashboard" &&
            activeMenu !== "c-all-leads" &&
            activeMenu !== "c-member" && (
              <div className="cad-card">
                <h2 className="cad-card-title">{currentMenuLabel}</h2>
                <p className="cad-role-desc" style={{ color: "#475569" }}>
                  Consultation Admin — {currentMenuLabel} view loaded successfully.
                </p>
              </div>
            )}
        </main>
      </div>
    </div>
  );
}