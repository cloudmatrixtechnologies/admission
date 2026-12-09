import React from 'react';
import './PersonalProfileSection.css';

export default function PersonalProfileSection({
  profile,
  isPersonalComplete,
  formatDisplayDate,
  onOpenEdit,
}) {
  const personal = profile?.personal || {};

  return (
    <section className="sp-detail-card sp-personal-section">
      <div
        className="sp-detail-card-head"
        onClick={() => onOpenEdit('personal')}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => e.key === 'Enter' && onOpenEdit('personal')}
      >
        <div className="sp-card-title-group">
          <div>
            <h3 className="sp-card-title">1. Personal Profile</h3>
            <p className="sp-card-sub">
              Student ID, name, DOB, gender, contact, community, religion &amp; status.
            </p>
          </div>
        </div>
        <div className="sp-card-status-right">
          <span className={`sp-status-pill ${isPersonalComplete ? 'pill-green' : 'pill-red'}`}>
            {isPersonalComplete ? '✓ Completed' : '! Incomplete'}
          </span>
          <span className="sp-chevron">›</span>
        </div>
      </div>

      <div className="sp-fields-grid-5">
        <div className="sp-field-item">
          <span className="sp-field-label">Student ID</span>
          <span className="sp-field-value">{profile?.studentCode || 'Not Provided'}</span>
        </div>
        <div className="sp-field-item">
          <span className="sp-field-label">Full Name</span>
          <span className="sp-field-value">{personal.fullName || 'Not Provided'}</span>
        </div>
        <div className="sp-field-item">
          <span className="sp-field-label">Date of Birth</span>
          <span className="sp-field-value">{formatDisplayDate(personal.dateOfBirth)}</span>
        </div>
        <div className="sp-field-item">
          <span className="sp-field-label">Gender</span>
          <span className="sp-field-value">{personal.gender || 'Not Provided'}</span>
        </div>
        <div className="sp-field-item">
          <span className="sp-field-label">Mobile Number</span>
          <span className="sp-field-value">{personal.mobileNumber || 'Not Provided'}</span>
        </div>
        <div className="sp-field-item">
          <span className="sp-field-label">Email ID</span>
          <span className="sp-field-value">{personal.email || 'Not Provided'}</span>
        </div>
        <div className="sp-field-item">
          <span className="sp-field-label">Community</span>
          <span className="sp-field-value">{personal.community || 'Not Provided'}</span>
        </div>
        <div className="sp-field-item">
          <span className="sp-field-label">Religion</span>
          <span className="sp-field-value">{personal.religion || 'Not Provided'}</span>
        </div>
        <div className="sp-field-item">
          <span className="sp-field-label">Parent / Guardian</span>
          <span className="sp-field-value">{personal.parentRelationship || 'Not Provided'}</span>
        </div>
        <div className="sp-field-item">
          <span className="sp-field-label">Account Status</span>
          <span className="sp-field-value">{profile?.accountStatus || 'active'}</span>
        </div>
      </div>
    </section>
  );
}