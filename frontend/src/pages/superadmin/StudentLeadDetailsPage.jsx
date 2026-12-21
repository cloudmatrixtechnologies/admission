import React, { useEffect, useState } from 'react';
import './StudentLeadDetails.css';
import { request } from '../../services/apiClient';

function normalizeRoleKey(role) {
  return String(role || '')
    .replace(/[\s_-]+/g, '')
    .toLowerCase();
}

function isAllowedLeadViewer(role) {
  const key = normalizeRoleKey(role);
  return key === 'superadmin' || key === 'manageradmin' || key === 'manager';
}

export default function StudentLeadDetailsPage({
  student,
  familyDetails: externalFamily,
  currentUserRole = 'Super Admin',
  onBack,
}) {
  const [familyData, setFamilyData] = useState(externalFamily || null);
  const [loadingFamily, setLoadingFamily] = useState(false);

  const studentId = student?.id || student?._id || student?.studentId;

  useEffect(() => {
    if (externalFamily) {
      setFamilyData(externalFamily);
      return;
    }

    if (student?.family) {
      setFamilyData(student.family);
      return;
    }

    if (!studentId) return;

    let active = true;
    setLoadingFamily(true);

    request(`/students/${studentId}/family`)
      .then((result) => {
        if (!active || !result) return;
        const doc = result?.family || result?.data || result || null;
        if (
          doc &&
          (doc.father ||
            doc.mother ||
            doc.guardian ||
            doc.siblings ||
            doc.residentialAddress)
        ) {
          setFamilyData(doc);
        }
      })
      .catch((err) => {
        if (err?.status !== 404 && err?.status !== 401) {
          // Fallback to student.family or empty fields when endpoint is not yet connected
        }
      })
      .finally(() => {
        if (active) setLoadingFamily(false);
      });

    return () => {
      active = false;
    };
  }, [studentId, externalFamily, student]);

  if (!isAllowedLeadViewer(currentUserRole)) {
    return (
      <div className="sld-restricted-card">
        <h2 className="sld-restricted-title">Access Restricted</h2>
        <p className="sld-restricted-desc">
          Full Student &amp; Parent details are available only for Super Admin and Manager Admin.
        </p>
        {onBack && (
          <div className="sld-bottom-bar">
            <button type="button" onClick={onBack} className="sld-action-btn">
              ← Back to All Leads
            </button>
          </div>
        )}
      </div>
    );
  }

  if (!student) {
    return (
      <div className="sld-card">
        <p className="sld-muted-text">No student lead selected.</p>
        {onBack && (
          <div className="sld-bottom-bar">
            <button type="button" onClick={onBack} className="sld-action-btn">
              ← Back to All Leads
            </button>
          </div>
        )}
      </div>
    );
  }

  const academic = student.academic || {};
  const educationHistory = Array.isArray(student.educationHistory)
    ? student.educationHistory
    : [];
  const family = familyData || {};
  const father = family.father || {};
  const mother = family.mother || {};
  const guardian = family.guardian || {};
  const siblings = Array.isArray(family.siblings) ? family.siblings : [];

  const formatDate = (val) => {
    if (!val) return '—';
    const d = new Date(val);
    if (Number.isNaN(d.getTime())) return String(val);
    return d.toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  };

  return (
    <div className="sld-page">
      {/* Top Bar */}
      <div className="sld-top-bar">
        <div>
          <h1 className="sld-title">
            {student.fullName || 'Student Details'} ({student.studentId || student.id})
          </h1>
          <p className="sld-subtitle">
            Complete Student &amp; Parent / Family Profile ({currentUserRole} View)
          </p>
        </div>

        <div className="sld-badges-row">
          <span className="sld-badge-college">
            College: {student.selectedCollege || academic.courseName || 'Not Specified'}
          </span>
          <span className="sld-badge-status">
            Status: {student.status || 'active'}
          </span>
        </div>
      </div>

      {/* 1. STUDENT BASIC & SELECTED COLLEGE/COURSE INFO */}
      <div className="sld-card">
        <h2 className="sld-card-title">Student Profile &amp; Admission Preference</h2>
        <div className="sld-grid-3">
          <div>
            <p className="sld-label">Full Name</p>
            <p className="sld-value">{student.fullName || '—'}</p>
          </div>
          <div>
            <p className="sld-label">Student ID</p>
            <p className="sld-value">{student.studentId || student.id || '—'}</p>
          </div>
          <div>
            <p className="sld-label">Email ID</p>
            <p className="sld-value">{student.email || '—'}</p>
          </div>
          <div>
            <p className="sld-label">Selected College</p>
            <p className="sld-value">{student.selectedCollege || '—'}</p>
          </div>
          <div>
            <p className="sld-label">Selected Course</p>
            <p className="sld-value">{student.selectedCourse || academic.courseName || '—'}</p>
          </div>
          <div>
            <p className="sld-label">Parent Relationship</p>
            <p className="sld-value">{student.parentRelationship || '—'}</p>
          </div>
          <div>
            <p className="sld-label">Date of Birth</p>
            <p className="sld-value">{formatDate(student.dateOfBirth)}</p>
          </div>
          <div>
            <p className="sld-label">Gender / Religion / Community</p>
            <p className="sld-value">
              {[student.gender, student.religion, student.community].filter(Boolean).join(' • ') ||
                '—'}
            </p>
          </div>
          <div>
            <p className="sld-label">Registered At</p>
            <p className="sld-value">{formatDate(student.createdAt)}</p>
          </div>
        </div>
      </div>

      {/* 2. ACADEMIC DETAILS */}
      <div className="sld-card">
        <h2 className="sld-card-title">Academic Summary</h2>
        <div className="sld-grid-3 sld-academic-top">
          <div>
            <p className="sld-label">Board</p>
            <p className="sld-value">{academic.board || '—'}</p>
          </div>
          <div>
            <p className="sld-label">Current Education Level</p>
            <p className="sld-value">{academic.currentEducationLevel || '—'}</p>
          </div>
          <div>
            <p className="sld-label">Course Name &amp; Duration</p>
            <p className="sld-value">
              {[academic.courseName, academic.courseDuration].filter(Boolean).join(' • ') || '—'}
            </p>
          </div>
          <div>
            <p className="sld-label">Stream / Group</p>
            <p className="sld-value">{academic.streamOrGroup || '—'}</p>
          </div>
          <div>
            <p className="sld-label">Higher Education Path</p>
            <p className="sld-value">{academic.higherEducationPath || '—'}</p>
          </div>
        </div>

        {Array.isArray(academic.marksDetails) && academic.marksDetails.length > 0 && (
          <div>
            <p className="sld-label">Subject Marks Details</p>
            <div className="sld-marks-wrap">
              {academic.marksDetails.map((m, idx) => (
                <span key={idx} className="sld-mark-chip">
                  {m.subjectName}: {m.marksObtained}/{m.maximumMarks}
                  {m.percentage !== undefined ? ` (${m.percentage}%)` : ''}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* 3. EDUCATION HISTORY */}
      <div className="sld-card">
        <h2 className="sld-card-title">
          Education History ({educationHistory.length})
        </h2>
        {educationHistory.length === 0 ? (
          <p className="sld-muted-text">No education history records found.</p>
        ) : (
          <div className="sld-edu-list">
            {educationHistory.map((edu, idx) => (
              <div key={edu._id || idx} className="sld-edu-item">
                <div className="sld-edu-head">
                  <strong className="sld-edu-title">
                    {edu.qualificationName || edu.educationLevel}
                    {edu.schoolClass ? ` (${edu.schoolClass})` : ''}
                    {edu.courseName ? ` — ${edu.courseName}` : ''}
                  </strong>
                  <span className="sld-edu-pill">{edu.status || 'record'}</span>
                </div>
                <p className="sld-edu-meta">
                  Institution: <strong>{edu.institutionName || '—'}</strong>
                  {edu.boardOrUniversity ? ` • Board/Univ: ${edu.boardOrUniversity}` : ''}
                  {edu.totalMarksObtained !== undefined
                    ? ` • Marks: ${edu.totalMarksObtained}/${edu.maximumTotalMarks || ''}`
                    : ''}
                  {edu.hasCurrentArrear ? ` • Arrears: ${edu.currentArrearCount}` : ''}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 4. PARENT & FAMILY DETAILS */}
      <div className="sld-card">
        <h2 className="sld-card-title">Parent &amp; Family Details</h2>

        {loadingFamily ? (
          <p className="sld-muted-text">Loading family details...</p>
        ) : (
          <div className="sld-family-stack">
            <div className="sld-grid-3">
              {/* Father */}
              <div className="sld-person-card">
                <p className="sld-label">Father Details</p>
                <p className="sld-value">{father.fullName || '—'}</p>
                <p className="sld-person-line">
                  Mobile: <strong>{father.mobileNumber || '—'}</strong>
                </p>
                <p className="sld-person-line">
                  Occupation: <strong>{father.occupation || '—'}</strong>
                </p>
                <p className="sld-person-line">
                  Education: <strong>{father.education || '—'}</strong>
                </p>
                <p className="sld-person-line">
                  Annual Income:{' '}
                  <strong>
                    {father.annualIncome !== undefined ? `₹${father.annualIncome}` : '—'}
                  </strong>
                </p>
              </div>

              {/* Mother */}
              <div className="sld-person-card">
                <p className="sld-label">Mother Details</p>
                <p className="sld-value">{mother.fullName || '—'}</p>
                <p className="sld-person-line">
                  Mobile: <strong>{mother.mobileNumber || '—'}</strong>
                </p>
                <p className="sld-person-line">
                  Occupation: <strong>{mother.occupation || '—'}</strong>
                </p>
                <p className="sld-person-line">
                  Education: <strong>{mother.education || '—'}</strong>
                </p>
                <p className="sld-person-line">
                  Annual Income:{' '}
                  <strong>
                    {mother.annualIncome !== undefined ? `₹${mother.annualIncome}` : '—'}
                  </strong>
                </p>
              </div>

              {/* Guardian */}
              <div className="sld-person-card">
                <p className="sld-label">Guardian Details</p>
                <p className="sld-value">{guardian.fullName || '—'}</p>
                <p className="sld-person-line">
                  Relationship: <strong>{guardian.relationship || '—'}</strong>
                </p>
                <p className="sld-person-line">
                  Mobile: <strong>{guardian.mobileNumber || '—'}</strong>
                </p>
                <p className="sld-person-line">
                  Occupation: <strong>{guardian.occupation || '—'}</strong>
                </p>
              </div>
            </div>

            {/* Family Address & Income Summary */}
            <div className="sld-grid-3">
              <div>
                <p className="sld-label">Annual Family Income</p>
                <p className="sld-value">
                  {family.annualFamilyIncome !== undefined
                    ? `₹${family.annualFamilyIncome}`
                    : '—'}
                </p>
              </div>
              <div>
                <p className="sld-label">Total Family Members</p>
                <p className="sld-value">{family.totalFamilyMembers ?? '—'}</p>
              </div>
              <div>
                <p className="sld-label">District / State / Pincode</p>
                <p className="sld-value">
                  {[family.district, family.state, family.pincode].filter(Boolean).join(', ') ||
                    '—'}
                </p>
              </div>
              <div className="sld-span-full">
                <p className="sld-label">Residential Address</p>
                <p className="sld-value">{family.residentialAddress || '—'}</p>
              </div>
            </div>

            {/* Siblings */}
            {siblings.length > 0 && (
              <div>
                <p className="sld-label">Siblings ({siblings.length})</p>
                <div className="sld-siblings-wrap">
                  {siblings.map((sib, idx) => (
                    <div key={idx} className="sld-sibling-chip">
                      <strong>{sib.fullName}</strong>
                      {sib.age !== undefined ? ` • Age: ${sib.age}` : ''}
                      {sib.education ? ` • ${sib.education}` : ''}
                      {sib.occupation ? ` • ${sib.occupation}` : ''}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Bottom Right Back Button */}
      {onBack && (
        <div className="sld-bottom-bar">
          <button type="button" onClick={onBack} className="sld-back-btn">
            ← Back to All Leads
          </button>
        </div>
      )}
    </div>
  );
}