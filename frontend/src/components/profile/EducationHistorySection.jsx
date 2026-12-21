import React from 'react';
import './EducationHistorySection.css';

function formatPeriodList(results = [], prefix, numKey, nameKey = '') {
  if (!Array.isArray(results) || results.length === 0) return '';
  return results
    .map((item) => {
      const label = nameKey && item?.[nameKey]
        ? `${prefix} ${item?.[numKey]} (${item[nameKey]})`
        : `${prefix} ${item?.[numKey]}`;
      const metrics = [];
      if (item?.sgpa !== undefined && item?.sgpa !== null) metrics.push(`SGPA ${item.sgpa}`);
      if (item?.cgpa !== undefined && item?.cgpa !== null) metrics.push(`CGPA ${item.cgpa}`);
      if (item?.percentage !== undefined && item?.percentage !== null) metrics.push(`${item.percentage}%`);
      if (item?.marksObtained !== undefined && item?.maximumMarks !== undefined) {
        metrics.push(`${item.marksObtained}/${item.maximumMarks}`);
      }
      if (item?.hasArrear || (Number(item?.arrearCount) || 0) > 0) {
        metrics.push(`Arrears: ${item.arrearCount || 1}`);
      }
      return metrics.length ? `${label} [${metrics.join(', ')}]` : label;
    })
    .join(' • ');
}

export default function EducationHistorySection({
  profile,
  isEducationComplete,
  onOpenEdit,
}) {
  const educationHistory = profile?.educationHistory || [];

  const handleHeaderKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onOpenEdit('education');
    }
  };

  return (
    <section className="sp-detail-card sp-education-section">
      <div
        className="sp-detail-card-head"
        onClick={() => onOpenEdit('education')}
        role="button"
        tabIndex={0}
        onKeyDown={handleHeaderKeyDown}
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
            const totalPair =
              edu.totalMarksObtained !== undefined &&
              edu.totalMarksObtained !== null &&
              edu.maximumTotalMarks !== undefined &&
              edu.maximumTotalMarks !== null
                ? `Total Marks: ${edu.totalMarksObtained}/${edu.maximumTotalMarks}`
                : '';

            const arrearLabel =
              edu.hasCurrentArrear || (Number(edu.currentArrearCount) || 0) > 0
                ? `Current Arrears: ${edu.currentArrearCount || 1}`
                : '';

            const periodSummary =
              edu.resultStructure === 'year'
                ? formatPeriodList(edu.yearResults, 'Year', 'yearNumber')
                : edu.resultStructure === 'professionalPhase'
                ? formatPeriodList(
                    edu.professionalPhaseResults,
                    'Phase',
                    'phaseNumber',
                    'phaseName'
                  )
                : formatPeriodList(edu.semesterResults, 'Sem', 'semesterNumber');

            const metaParts = [
              edu.schoolClass ? `Class: ${edu.schoolClass}` : '',
              edu.status ? `Status: ${edu.status}` : '',
              edu.boardOrUniversity || '',
              edu.streamOrCourse || '',
              edu.yearOfPassing ? `Year: ${edu.yearOfPassing}` : '',
              totalPair,
              arrearLabel,
              periodSummary || edu.detailSummary || '',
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
                {edu.yearOfPassing && (
                  <span className="sp-record-tag">{edu.yearOfPassing}</span>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}