import React from 'react';
import './EducationHistorySection.css';

export default function EducationHistorySection({
  profile,
  isEducationComplete,
  onOpenEdit,
}) {
  const educationHistory = profile?.educationHistory || [];

  return (
    <section className="sp-detail-card sp-education-section">
      <div
        className="sp-detail-card-head"
        onClick={() => onOpenEdit('education')}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => e.key === 'Enter' && onOpenEdit('education')}
      >
        <div className="sp-card-title-group">
          <div>
            <h3 className="sp-card-title">2. Education History</h3>
            <p className="sp-card-sub">
              School, Diploma, ITI, UG and PG records and academic path details.
            </p>
          </div>
        </div>
        <div className="sp-card-status-right">
          <span className={`sp-status-pill ${isEducationComplete ? 'pill-green' : 'pill-red'}`}>
            {isEducationComplete ? `✓ ${educationHistory.length} Added` : '! Incomplete'}
          </span>
          <span className="sp-chevron">›</span>
        </div>
      </div>

      {educationHistory.length > 0 && (
        <div className="sp-records-list">
          {educationHistory.map((edu) => {
            const metaParts = [
              edu.schoolClass ? `Class: ${edu.schoolClass}` : '',
              edu.status ? `Status: ${edu.status}` : '',
              edu.boardOrUniversity || '',
              edu.streamOrCourse || '',
              edu.yearOfPassing ? `Year: ${edu.yearOfPassing}` : '',
              edu.detailSummary || '',
              profile?.academic?.higherEducationPath
                ? `Path: ${String(profile.academic.higherEducationPath).toUpperCase()}`
                : '',
            ].filter(Boolean);

            return (
              <div
                key={edu.id}
                className="sp-record-card-row"
                onClick={() => onOpenEdit('education')}
              >
                <div>
                  <div className="sp-record-title">
                    {edu.level} — {edu.institution}
                  </div>
                  <div className="sp-record-sub">{metaParts.join(' • ')}</div>
                </div>
                {edu.yearOfPassing && <span className="sp-record-tag">{edu.yearOfPassing}</span>}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}