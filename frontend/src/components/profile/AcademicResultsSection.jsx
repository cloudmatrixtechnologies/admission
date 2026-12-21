import React from 'react';
import './AcademicResultsSection.css';

export default function AcademicResultsSection({
  academicResults = [],
  isResultsComplete,
  onOpenEdit,
}) {
  const handleHeaderKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onOpenEdit('results');
    }
  };

  return (
    <section className="sp-detail-card sp-results-section">
      <div
        className="sp-detail-card-head"
        onClick={() => onOpenEdit('results')}
        role="button"
        tabIndex={0}
        onKeyDown={handleHeaderKeyDown}
      >
        <div className="sp-card-title-group">
          <div>
            <h3 className="sp-card-title">3. Academic Results</h3>
            <p className="sp-card-sub">
              Subject marks, totals, semester marks, percentages and grades.
            </p>
          </div>
        </div>
        <div className="sp-card-status-right">
          <span className={`sp-status-pill ${isResultsComplete ? 'pill-green' : 'pill-red'}`}>
            {isResultsComplete ? `✓ ${academicResults.length} Added` : '! Incomplete'}
          </span>
          <span className="sp-chevron">›</span>
        </div>
      </div>

      {academicResults.length > 0 && (
        <div className="sp-records-list">
          {academicResults.map((res) => (
            <div
              key={res.id}
              className="sp-record-card-row"
              onClick={() => onOpenEdit('results')}
            >
              <div>
                <div className="sp-record-title">{res.title}</div>
                <div className="sp-record-sub">
                  {[res.marksOrGrade, res.subjectNotes].filter(Boolean).join(' • ')}
                </div>
              </div>
              {res.percentageOrCgpa && (
                <span className="sp-record-tag tag-blue">{res.percentageOrCgpa}</span>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}