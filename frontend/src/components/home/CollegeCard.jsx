import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { createApplication } from '../../services/applicationService';
import WishlistAuthModal from '../auth/WishlistAuthModal';

export default function CollegeCard({
  college = {},
  selectedCourse = '',
  selectedCourseId = '',
  onToggleWishlist,
}) {
  const { isAuthenticated } = useAuth();

  const targetId = college._id || college.collegeId || college.id || '';

  const {
    collegeName = 'Unnamed Institution',
    collegeCode,
    thumbnailImageUrl,
    thumbnailImage,
    coverImageUrl,
    coverImage,
    rating,
    reviewCount = 0,
    collegeType,
    institutionType,
    category,
    affiliatedUniversity,
    affiliation,
    approvedBy,
    accreditations = [],
    featuredBadge,
    shortDescription,
    description,
    placementSupport,
    feeRange,
    totalSeats,
    coursesOffered = [],
    district,
    city,
    state,
    establishedYear,
    isWishlisted = false,
  } = college;

  const displayImage =
    thumbnailImageUrl || thumbnailImage || coverImageUrl || coverImage || null;

  const locationLabel = [district || city, state].filter(Boolean).join(', ');
  const summaryText = shortDescription || description || '';
  const typeLabel = institutionType || collegeType || category || '';
  const affiliationLabel = affiliatedUniversity || affiliation || '';

  const calculatedSeats =
    totalSeats ||
    (Array.isArray(coursesOffered) && coursesOffered.length > 0
      ? coursesOffered.reduce((sum, item) => sum + (Number(item?.seats) || 0), 0)
      : null);

  const badgesList = [
    ...(Array.isArray(accreditations) ? accreditations : []),
    ...(approvedBy && !accreditations?.includes(approvedBy)
      ? [`${approvedBy} Approved`]
      : []),
    ...(affiliationLabel ? [`Affil. ${affiliationLabel}`] : []),
    ...(placementSupport ? [`🎯 ${placementSupport}`] : []),
  ].filter(Boolean);

  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [isApplying, setIsApplying] = useState(false);
  const [popupState, setPopupState] = useState({ title: '', message: '' });

  // Resolve course ObjectId if passed directly or matched inside coursesOffered
  const resolveCourseId = () => {
    if (selectedCourseId) return selectedCourseId;
    if (!Array.isArray(coursesOffered) || coursesOffered.length === 0) return '';
    if (selectedCourse) {
      const q = selectedCourse.toLowerCase();
      const matched = coursesOffered.find((item) => {
        const name = String(item?.courseName || item?.name || '').toLowerCase();
        return name === q || name.includes(q);
      });
      if (matched) return matched?.course?._id || matched?.course || matched?._id || '';
    }
    const first = coursesOffered[0];
    return first?.course?._id || first?.course || first?._id || '';
  };

  const submitApplicationNow = async () => {
    const courseId = resolveCourseId();
    if (!targetId || !courseId) {
      setPopupState({
        title: 'Select a Course',
        message: 'Please open the college details page to choose a course before applying.',
      });
      return;
    }

    setIsApplying(true);
    try {
      await createApplication({ collegeId: targetId, courseId });
      setPopupState({
        title: 'Application Submitted',
        message: `Applied to ${collegeName}${selectedCourse ? ` for ${selectedCourse}` : ''}.`,
      });
    } catch (err) {
      setPopupState({
        title: 'Unable to Apply',
        message: err?.message || 'Could not submit your application. Please try again.',
      });
    } finally {
      setIsApplying(false);
    }
  };

  const handleApplyClick = (e) => {
    e.preventDefault();
    if (!isAuthenticated) {
      setIsAuthModalOpen(true);
      return;
    }
    submitApplicationNow();
  };

  const handleAuthComplete = () => {
    setIsAuthModalOpen(false);
    submitApplicationNow();
  };

  return (
    <div className="college-card">
      <div className="card-top-media">
        {displayImage ? (
          <img
            src={displayImage}
            alt={collegeName}
            loading="lazy"
            onError={(e) => {
              e.currentTarget.style.display = 'none';
            }}
          />
        ) : (
          <div className="card-media-empty" aria-hidden="true" />
        )}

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
        {(locationLabel || establishedYear) && (
          <div className="card-location-meta">
            {locationLabel ? `📍 ${locationLabel}` : ''}
            {locationLabel && establishedYear ? ' • ' : ''}
            {establishedYear ? `Est. ${establishedYear}` : ''}
          </div>
        )}

        <h3 className="card-institution-name" title={collegeName}>
          {collegeName} {collegeCode ? `(${collegeCode})` : ''}
        </h3>

        <div className="card-rating-strip">
          <span className="rating-score">
            ★ {rating ? Number(rating).toFixed(1) : 'New'}
          </span>
          <span className="review-count">({reviewCount} reviews)</span>
          {typeLabel && <span className="institution-type-tag">{typeLabel}</span>}
        </div>

        {summaryText && (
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
            title={summaryText}
          >
            {summaryText}
          </p>
        )}

        {badgesList.length > 0 && (
          <div className="card-badges-list">
            {badgesList.slice(0, 4).map((badge, idx) => (
              <span key={idx} className="accreditation-pill">
                {badge}
              </span>
            ))}
          </div>
        )}

        <div className="card-specs-footer">
          <div>
            <span className="specs-label">ANNUAL FEE</span>
            <span className="specs-val">
              {feeRange?.minFee
                ? `₹${Number(feeRange.minFee).toLocaleString()}`
                : '—'}
              {feeRange?.maxFee
                ? ` - ₹${Number(feeRange.maxFee).toLocaleString()}`
                : ''}
            </span>
          </div>
          <div className="specs-right">
            <span className="specs-label">SEATS</span>
            <span className="specs-val">
              {calculatedSeats ? `${calculatedSeats}+` : '—'}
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
          disabled={isApplying}
          className="btn-card-courses"
        >
          {isApplying ? 'Applying...' : 'Apply Now'}
        </button>
      </div>

      {popupState.message && (
        <div
          className="sp-modal-overlay"
          onClick={() => setPopupState({ title: '', message: '' })}
        >
          <div className="sp-modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="sp-modal-header">
              <h3 className="sp-preview-title">{popupState.title}</h3>
              <button
                type="button"
                className="sp-modal-close"
                onClick={() => setPopupState({ title: '', message: '' })}
              >
                ✕
              </button>
            </div>
            <p className="sp-preview-body">{popupState.message}</p>
            <div className="sp-modal-footer">
              <button
                type="button"
                className="btn-sp-save"
                onClick={() => setPopupState({ title: '', message: '' })}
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