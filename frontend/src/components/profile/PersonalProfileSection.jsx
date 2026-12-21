import React from 'react';
import './PersonalProfileSection.css';

const emptyIfBlank = (val) => {
  if (val === null || val === undefined) return '';
  const str = String(val).trim();
  return str === '' ? '' : String(val);
};

export default function PersonalProfileSection({
  profile,
  isPersonalComplete,
  formatDisplayDate,
  onOpenEdit,
}) {
  const personal = profile?.personal || {};
  const addr = personal.currentAddress || {};

  const handleHeaderKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onOpenEdit('personal');
    }
  };

  return (
    <section className="sp-detail-card sp-personal-section">
      <div
        className="sp-detail-card-head"
        onClick={() => onOpenEdit('personal')}
        role="button"
        tabIndex={0}
        onKeyDown={handleHeaderKeyDown}
      >
        <div className="sp-card-title-group">
          <div>
            <h3 className="sp-card-title">1. Personal Profile</h3>
            <p className="sp-card-sub">
              Personal details and current address information.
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
          <span className="sp-field-label">Full Name *</span>
          <span className="sp-field-value">{emptyIfBlank(personal.fullName)}</span>
        </div>
        <div className="sp-field-item">
          <span className="sp-field-label">Email Address *</span>
          <span className="sp-field-value">{emptyIfBlank(personal.email)}</span>
        </div>
        <div className="sp-field-item">
          <span className="sp-field-label">Mobile Number *</span>
          <span className="sp-field-value">{emptyIfBlank(personal.mobileNumber)}</span>
        </div>
        <div className="sp-field-item">
          <span className="sp-field-label">Parent / Guardian Relationship *</span>
          <span className="sp-field-value">{emptyIfBlank(personal.parentRelationship)}</span>
        </div>
        <div className="sp-field-item">
          <span className="sp-field-label">Date of Birth *</span>
          <span className="sp-field-value">
            {personal.dateOfBirth ? formatDisplayDate(personal.dateOfBirth) : ''}
          </span>
        </div>
        <div className="sp-field-item">
          <span className="sp-field-label">Gender *</span>
          <span className="sp-field-value">{emptyIfBlank(personal.gender)}</span>
        </div>
        <div className="sp-field-item">
          <span className="sp-field-label">Community</span>
          <span className="sp-field-value">{emptyIfBlank(personal.community)}</span>
        </div>
        <div className="sp-field-item">
          <span className="sp-field-label">Blood Group</span>
          <span className="sp-field-value">{emptyIfBlank(personal.bloodGroup)}</span>
        </div>
        <div className="sp-field-item">
          <span className="sp-field-label">Mother Tongue</span>
          <span className="sp-field-value">{emptyIfBlank(personal.motherTongue)}</span>
        </div>
        <div className="sp-field-item">
          <span className="sp-field-label">Religion</span>
          <span className="sp-field-value">{emptyIfBlank(personal.religion)}</span>
        </div>
        <div className="sp-field-item">
          <span className="sp-field-label">Caste</span>
          <span className="sp-field-value">{emptyIfBlank(personal.caste)}</span>
        </div>
        <div className="sp-field-item">
          <span className="sp-field-label">Current Address</span>
          <span className="sp-field-value">{emptyIfBlank(addr.addressLine1)}</span>
        </div>
        <div className="sp-field-item">
          <span className="sp-field-label">State</span>
          <span className="sp-field-value">{emptyIfBlank(addr.state ?? personal.state)}</span>
        </div>
        <div className="sp-field-item">
          <span className="sp-field-label">District</span>
          <span className="sp-field-value">{emptyIfBlank(addr.district ?? personal.district)}</span>
        </div>
        <div className="sp-field-item">
          <span className="sp-field-label">Pincode</span>
          <span className="sp-field-value">{emptyIfBlank(addr.pincode)}</span>
        </div>
      </div>
    </section>
  );
}