import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { createCollegeApplication } from '../../pages/StudentProfilePage';
import WishlistAuthModal from '../auth/WishlistAuthModal';

const DEFAULT_CAMPUS_IMAGE =
  'https://images.unsplash.com/photo-1562774053-701939374585?auto=format&fit=crop&w=800&q=80';

export default function CollegeCard({
  college = {},
  selectedCourse = '',
  onToggleWishlist,
}) {
  const targetId =
    college.collegeId ||
    college.id ||
    college._id ||
    college.collegeCode ||
    'col_001';

  const {
    collegeName = 'Unnamed Institution',
    collegeCode,
    thumbnailImage,
    coverImage,
    rating = 0,
    reviewCount = 0,
    collegeType,
    institutionType = 'Institution',
    affiliatedUniversity,
    approvedBy,
    accreditations = [],
    featuredBadge,
    shortDescription,
    placementSupport,
    feeRange = { minFee: 0, maxFee: 0 },
    totalSeats = 0,
    coursesOffered = [],
    city = 'Salem',
    state = 'Tamil Nadu',
    establishedYear,
    isWishlisted = false,
  } = college;

  const displayImage = thumbnailImage || coverImage || DEFAULT_CAMPUS_IMAGE;

  const calculatedSeats =
    totalSeats ||
    (Array.isArray(coursesOffered) && coursesOffered.length > 0
      ? coursesOffered.reduce((sum, item) => sum + (Number(item?.seats) || 0), 0)
      : null);

  const badgesList = [
    ...(Array.isArray(accreditations) ? accreditations : []),
    ...(approvedBy && !accreditations?.includes(approvedBy) ? [`${approvedBy} Approved`] : []),
    ...(affiliatedUniversity ? [`Affil. ${affiliatedUniversity}`] : []),
    ...(placementSupport ? [`🎯 ${placementSupport}`] : []),
  ].filter(Boolean);

  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [appliedPopupText, setAppliedPopupText] = useState('');

  const submitApplicationNow = () => {
    const courseLabel = selectedCourse || 'General Admission';
    createCollegeApplication(college, courseLabel);
    setAppliedPopupText(`Applied to ${collegeName} for ${courseLabel}.`);
  };

  const handleApplyClick = (e) => {
    e.preventDefault();

    const isSignedInOrRegistered = Boolean(
      localStorage.getItem('auth_token') ||
        localStorage.getItem('token') ||
        localStorage.getItem('admizan_student_session')
    );

    if (!isSignedInOrRegistered) {
      setIsAuthModalOpen(true);
      return;
    }

    submitApplicationNow();
  };

  const handleAuthComplete = ({ registrationResponse, studentSummary }) => {
    try {
      localStorage.setItem(
        'admizan_student_session',
        JSON.stringify({
          isRegistered: true,
          fullName: studentSummary?.fullName || 'Student',
          accountType: registrationResponse?.accountType || 'parentOnly',
          registeredAt: new Date().toISOString(),
        })
      );
      window.dispatchEvent(new Event('admizan-session-updated'));
    } catch {
      // Ignore storage error
    }

    setIsAuthModalOpen(false);
    submitApplicationNow();
  };

  return (
    <div className="college-card">
      <div className="card-top-media">
        <img
          src={displayImage}
          alt={collegeName}
          loading="lazy"
          onError={(e) => {
            e.currentTarget.onerror = null;
            e.currentTarget.src = DEFAULT_CAMPUS_IMAGE;
          }}
        />

        {featuredBadge && (
          <span className="card-featured-pill">★ {featuredBadge}</span>
        )}

        <button
          type="button"
          aria-label="Wishlist toggle"
          className={`card-wishlist-toggle ${isWishlisted ? 'wishlisted' : ''}`}
          onClick={() => onToggleWishlist && onToggleWishlist(targetId)}
        >
          <svg
            className="wishlist-heart-svg"
            viewBox="0 0 24 24"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
          </svg>
        </button>
      </div>

      <div className="card-content-body">
        <div className="card-location-meta">
          📍 {city}, {state} {establishedYear ? `• Est. ${establishedYear}` : ''}
        </div>

        <h3 className="card-institution-name" title={collegeName}>
          {collegeName} {collegeCode ? `(${collegeCode})` : ''}
        </h3>

        <div className="card-rating-strip">
          <span className="rating-score">
            ★ {rating ? Number(rating).toFixed(1) : 'New'}
          </span>
          <span className="review-count">({reviewCount} reviews)</span>
          <span className="institution-type-tag">
            {institutionType || collegeType || 'Institution'}
          </span>
        </div>

        {shortDescription && (
          <p
            style={{
              fontSize: '12px',
              color: '#64748b',
              lineHeight: '1.4',
              marginBottom: '10px',
              display: '-webkit-box',
              WebkitLineClamp: 2,
              WebkitBoxOrient: 'vertical',
              overflow: 'hidden',
            }}
            title={shortDescription}
          >
            {shortDescription}
          </p>
        )}

        <div className="card-badges-list">
          {badgesList.slice(0, 4).map((badge, idx) => (
            <span key={idx} className="accreditation-pill">
              {badge}
            </span>
          ))}
        </div>

        <div className="card-specs-footer">
          <div>
            <span className="specs-label">ANNUAL FEE</span>
            <span className="specs-val">
              {feeRange?.minFee ? `₹${Number(feeRange.minFee).toLocaleString()}` : 'N/A'}
              {feeRange?.maxFee ? ` - ₹${Number(feeRange.maxFee).toLocaleString()}` : ''}
            </span>
          </div>
          <div className="specs-right">
            <span className="specs-label">SEATS</span>
            <span className="specs-val">
              {calculatedSeats ? `${calculatedSeats}+` : 'Available'}
            </span>
          </div>
        </div>
      </div>

      <div className="card-button-actions">
        <Link
          to={`/colleges/${targetId}`}
          state={{ college }}
          className="btn-card-details"
        >
          View Details
        </Link>
        <button
          type="button"
          onClick={handleApplyClick}
          className="btn-card-courses"
        >
          Apply Now
        </button>
      </div>

      {appliedPopupText && (
        <div className="sp-modal-overlay" onClick={() => setAppliedPopupText('')}>
          <div className="sp-modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="sp-modal-header">
              <h3 className="sp-preview-title">Application Submitted</h3>
              <button
                type="button"
                className="sp-modal-close"
                onClick={() => setAppliedPopupText('')}
              >
                ✕
              </button>
            </div>
            <p className="sp-preview-body">{appliedPopupText}</p>
            <div className="sp-modal-footer">
              <button
                type="button"
                className="btn-sp-save"
                onClick={() => setAppliedPopupText('')}
              >
                OK
              </button>
            </div>
          </div>
        </div>
      )}

      <WishlistAuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        pendingCollege={college}
        onRegistrationComplete={handleAuthComplete}
      />
    </div>
  );
}