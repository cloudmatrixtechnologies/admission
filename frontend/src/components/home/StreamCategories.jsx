import React from 'react';
import './StreamCategories.css';

const CATEGORIES = [
  {
    id: 'Engineering',
    name: 'Engineering',
    subtext: 'B.E / B.Tech & Mech',
    accentColor: '#2563eb',
    bgColor: '#eff6ff',
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="12" cy="12" r="3" />
        <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
      </svg>
    ),
  },
  {
    id: 'Arts & Science',
    name: 'Arts & Science',
    subtext: 'B.Sc, B.Com, B.A & PG',
    accentColor: '#7c3aed',
    bgColor: '#f5f3ff',
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M3 21h18M3 10h18M5 10v11M19 10v11M9 10v11M15 10v11M12 2L2 7h20L12 2z" />
      </svg>
    ),
  },
  {
    id: 'Paramedical',
    name: 'Paramedical',
    subtext: 'Allied Health & Nursing',
    accentColor: '#059669',
    bgColor: '#ecfdf5',
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M12 5v14M5 12h14" />
      </svg>
    ),
  },
  {
    id: 'Diploma',
    name: 'Diploma',
    subtext: 'Polytechnic & Tech',
    accentColor: '#0284c7',
    bgColor: '#f0f9ff',
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
        <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
        <line x1="12" y1="6" x2="16" y2="6" />
        <line x1="12" y1="10" x2="16" y2="10" />
      </svg>
    ),
  },
  {
    id: 'ITI',
    name: 'ITI',
    subtext: 'Vocational & Trades',
    accentColor: '#ea580c',
    bgColor: '#fff7ed',
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" />
      </svg>
    ),
  },
];

export default function StreamCategories({ selectedStream = '', onSelectStream }) {
  return (
    <section className="stream-section">
      <div className="section-title-wrap">
        <div>
          <h2 className="stream-section-heading">Explore by College Type</h2>
          <p className="stream-section-sub">Select a category to filter institutions</p>
        </div>
      </div>

      <div className="stream-tile-grid">
        {CATEGORIES.map((cat) => {
          const isSelected = selectedStream.toLowerCase() === cat.id.toLowerCase();

          return (
            <button
              key={cat.id}
              type="button"
              className={`stream-tile-card ${isSelected ? 'active' : ''}`}
              onClick={() => onSelectStream(cat.id)}
            >
              <div
                className="stream-tile-icon-wrap"
                style={{
                  backgroundColor: isSelected ? 'rgba(255, 255, 255, 0.2)' : cat.bgColor,
                  color: isSelected ? '#ffffff' : cat.accentColor,
                }}
              >
                {cat.icon}
              </div>

              <div className="stream-tile-text">
                <span className="stream-tile-name">{cat.name}</span>
                <span className="stream-tile-subtext">{cat.subtext}</span>
              </div>

              <div className="stream-tile-footer">
                <span className="stream-tile-link-text">Explore</span>
                <span className="stream-tile-arrow">→</span>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}