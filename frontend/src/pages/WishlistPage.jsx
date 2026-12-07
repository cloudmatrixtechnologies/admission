// src/pages/WishlistPage.jsx
import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import './WishlistPage.css';

const MAX_COMPARE = 5;

const FALLBACK_COLLEGE_IMAGE =
  'https://images.unsplash.com/photo-1562774053-701939374585?auto=format&fit=crop&w=800&q=80';

const FALLBACK_COURSE_IMAGE =
  'https://images.unsplash.com/photo-1523050854058-8df90110c9f1?auto=format&fit=crop&w=800&q=80';

const isCourseItem = (item) => {
  if (!item || typeof item !== 'object') return false;
  if (item.itemType === 'course' || item.type === 'course' || item.category === 'course') {
    return true;
  }
  return Boolean(
    item.courseId ||
      item.courseName ||
      item.courseTitle ||
      item.duration ||
      item.eligibility ||
      item.courseFee ||
      item.courseFees
  );
};

const getItemId = (item) =>
  item?.collegeId || item?.courseId || item?.id || item?._id;

const getCourseImage = (course) =>
  course?.thumbnailImage ||
  course?.courseImage ||
  course?.image ||
  course?.img ||
  course?.bannerImage ||
  FALLBACK_COURSE_IMAGE;

const getCourseTitle = (course) =>
  course?.courseName ||
  course?.courseTitle ||
  course?.name ||
  course?.title ||
  'Course';

const getCourseCollegeName = (course) =>
  course?.collegeName ||
  course?.institutionName ||
  course?.college?.collegeName ||
  course?.college?.name ||
  '';

const getCourseFeeText = (course) => {
  if (course?.fees) return course.fees;
  if (course?.courseFee) return course.courseFee;
  if (course?.courseFees) return course.courseFees;
  if (course?.annualFee) return course.annualFee;
  if (course?.feeRange?.minFee) {
    const min = `₹${Number(course.feeRange.minFee).toLocaleString()}`;
    const max = course.feeRange?.maxFee
      ? ` - ₹${Number(course.feeRange.maxFee).toLocaleString()}`
      : '';
    return `${min}${max}`;
  }
  return 'Contact College';
};

export default function WishlistPage({ onWishlistUpdate }) {
  // Start with real localStorage items only (starts as empty array [] if none added)
  const [wishlistItems, setWishlistItems] = useState(() => {
    try {
      const stored = localStorage.getItem('admizan_wishlist');
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  });

  const [selectedCompareIds, setSelectedCompareIds] = useState([]);
  const [isCompareView, setIsCompareView] = useState(false);
  const [showClearConfirm, setShowClearConfirm] = useState(false);

  const collegeItems = useMemo(
    () => wishlistItems.filter((item) => !isCourseItem(item)),
    [wishlistItems]
  );

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });

    // Sync state and navbar count on mount
    try {
      const stored = localStorage.getItem('admizan_wishlist');
      const items = stored ? JSON.parse(stored) : [];
      setWishlistItems(items);
      if (onWishlistUpdate) onWishlistUpdate(items.length);
    } catch {
      setWishlistItems([]);
      if (onWishlistUpdate) onWishlistUpdate(0);
    }
  }, []);

  // Keep selectedCompareIds strictly to colleges currently in wishlist
  useEffect(() => {
    const validCollegeIds = new Set(collegeItems.map((c) => getItemId(c)));
    setSelectedCompareIds((prev) => {
      const filtered = prev.filter((id) => validCollegeIds.has(id));
      if (filtered.length < 2) {
        setIsCompareView(false);
      }
      return filtered.length === prev.length ? prev : filtered;
    });
  }, [collegeItems]);

  // Remove an item directly from wishlist and localStorage
  const handleRemoveItem = (itemId) => {
    const updated = wishlistItems.filter((item) => getItemId(item) !== itemId);
    setWishlistItems(updated);
    setSelectedCompareIds((prev) => prev.filter((id) => id !== itemId));

    try {
      localStorage.setItem('admizan_wishlist', JSON.stringify(updated));
    } catch (e) {
      console.error(e);
    }

    if (onWishlistUpdate) {
      onWishlistUpdate(updated.length);
    }
  };

  // Clear all saved items
  const handleClearAllClick = () => {
    setShowClearConfirm(true);
  };

  const handleConfirmClearAll = () => {
    setWishlistItems([]);
    setSelectedCompareIds([]);
    setIsCompareView(false);
    setShowClearConfirm(false);
    try {
      localStorage.removeItem('admizan_wishlist');
    } catch (e) {
      console.error(e);
    }
    if (onWishlistUpdate) {
      onWishlistUpdate(0);
    }
  };

  // Toggle single college selection for comparison (max 5; courses are excluded)
  const handleToggleCompare = (collegeId) => {
    const isCollege = collegeItems.some((c) => getItemId(c) === collegeId);
    if (!isCollege) return;

    setSelectedCompareIds((prev) => {
      if (prev.includes(collegeId)) {
        return prev.filter((id) => id !== collegeId);
      }
      if (prev.length >= MAX_COMPARE) {
        return prev;
      }
      return [...prev, collegeId];
    });
  };

  // Toggle top checkbox: selects up to 5 colleges only or clears selection
  const handleToggleSelectAllCompare = () => {
    if (selectedCompareIds.length > 0) {
      setSelectedCompareIds([]);
      return;
    }
    const firstFiveCollegeIds = collegeItems
      .slice(0, MAX_COMPARE)
      .map((item) => getItemId(item));
    setSelectedCompareIds(firstFiveCollegeIds);
  };

  const comparedColleges = useMemo(() => {
    return collegeItems.filter((item) =>
      selectedCompareIds.includes(getItemId(item))
    );
  }, [collegeItems, selectedCompareIds]);

  const handleOpenCompareView = () => {
    if (comparedColleges.length < 2) return;
    setIsCompareView(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleRemoveFromCompare = (collegeId) => {
    const remaining = selectedCompareIds.filter((id) => id !== collegeId);
    setSelectedCompareIds(remaining);
    if (remaining.length < 2) {
      setIsCompareView(false);
    }
  };

  // Build dynamic Key Takeaways for the Compare view
  const keyTakeaways = useMemo(() => {
    if (comparedColleges.length < 2) return [];
    const notes = [];

    const byRating = [...comparedColleges].sort(
      (a, b) => (Number(b.rating) || 0) - (Number(a.rating) || 0)
    );
    if (byRating[0]?.rating) {
      notes.push(
        `${byRating[0].collegeName} holds the highest student rating (${byRating[0].rating} ★)`
      );
    }

    const withMinFee = comparedColleges.filter((c) => c.feeRange?.minFee != null);
    if (withMinFee.length >= 2) {
      const lowestFee = [...withMinFee].sort(
        (a, b) => a.feeRange.minFee - b.feeRange.minFee
      )[0];
      notes.push(
        `${lowestFee.collegeName} has the lowest starting tuition (₹${lowestFee.feeRange.minFee.toLocaleString()}/yr)`
      );
    }

    const byIntake = [...comparedColleges].sort(
      (a, b) => (Number(b.totalSeats) || 0) - (Number(a.totalSeats) || 0)
    );
    if (byIntake[0]?.totalSeats) {
      notes.push(
        `${byIntake[0].collegeName} offers the largest intake (${byIntake[0].totalSeats}+ seats)`
      );
    }

    return notes.slice(0, 3);
  }, [comparedColleges]);

  const formatFeeRange = (college) => {
    if (!college.feeRange?.minFee) return 'Contact College';
    const min = `₹${college.feeRange.minFee.toLocaleString()}`;
    const max = college.feeRange?.maxFee
      ? ` - ₹${college.feeRange.maxFee.toLocaleString()}`
      : '';
    return `${min}${max}`;
  };

  return (
    <div className="wishlist-page-wrapper">
      {/* 1. Top Header */}
      <section className="wishlist-clean-header">
        <div className="wishlist-header-container">
          <div className="breadcrumbs-line">
            <Link to="/" className="b-link">Home</Link>
            <span className="b-sep">/</span>
            {isCompareView ? (
              <>
                <button
                  type="button"
                  className="b-link-btn"
                  onClick={() => setIsCompareView(false)}
                >
                  My Wishlist
                </button>
                <span className="b-sep">/</span>
                <span className="b-curr">Compare Colleges</span>
              </>
            ) : (
              <span className="b-curr">My Wishlist</span>
            )}
          </div>

          <div className="wishlist-title-strip">
            <div>
              <h1 className="wishlist-heading">
                {isCompareView ? 'Compare Colleges' : 'Shortlisted Items'}
              </h1>
              <p className="wishlist-subheading">
                {isCompareView
                  ? 'Detailed side-by-side comparison of your selected colleges.'
                  : 'Compare your saved colleges, review courses, and plan your admission applications.'}
              </p>
            </div>

            {isCompareView ? (
              <button
                type="button"
                className="btn-back-wishlist"
                onClick={() => setIsCompareView(false)}
              >
                ← Back to Wishlist
              </button>
            ) : (
              wishlistItems.length > 0 && (
                <button type="button" className="btn-clear-wishlist" onClick={handleClearAllClick}>
                  Clear All ({wishlistItems.length})
                </button>
              )
            )}
          </div>
        </div>
      </section>

      {/* 2. Control Bar: Saved Count (Left) & College Compare Option (Right) */}
      {!isCompareView && wishlistItems.length > 0 && (
        <section className="wishlist-controls-strip">
          <div className="wishlist-controls-container">
            <div className="wishlist-bar-left">
              <div className="saved-colleges-pill">
                <span className="saved-heart-icon" aria-hidden="true">♥</span>
                <span>Saved Items</span>
                <span className="saved-pill-count">{wishlistItems.length}</span>
              </div>

              {collegeItems.length > 0 && (
                <label className="compare-master-check">
                  <input
                    type="checkbox"
                    checked={selectedCompareIds.length > 0}
                    onChange={handleToggleSelectAllCompare}
                  />
                  <span className="compare-master-title">Compare Colleges</span>
                  <span className="compare-master-hint">
                    Select colleges only (up to 5 at a time)
                  </span>
                </label>
              )}
            </div>

            <div className="wishlist-bar-right">
              <button
                type="button"
                className="btn-compare-trigger"
                disabled={selectedCompareIds.length < 2}
                onClick={handleOpenCompareView}
                title={
                  selectedCompareIds.length < 2
                    ? 'Select at least 2 colleges to compare'
                    : 'Compare selected colleges'
                }
              >
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M16 16l3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z" />
                  <path d="M2 16l3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z" />
                  <path d="M7 21h10" />
                  <path d="M12 3v18" />
                  <path d="M3 7h2c2 0 5-1 7-2 2 1 5 2 7 2h2" />
                </svg>
                <span>Compare ({selectedCompareIds.length})</span>
              </button>
            </div>
          </div>
        </section>
      )}

      {/* 3. Main Workspace: Comparison Table OR Wishlist Grid */}
      <main className="wishlist-main-workspace">
        <div className="wishlist-workspace-container">
          {isCompareView && comparedColleges.length >= 2 ? (
            <div className="compare-workspace-section">
              <div className="compare-table-card">
                <div className="compare-table-scroll">
                  <table className="compare-matrix-table">
                    <thead>
                      <tr>
                        <th className="compare-corner-cell">
                          <div className="compare-corner-title">Comparison</div>
                          <div className="compare-corner-sub">
                            {comparedColleges.length} Colleges Selected
                          </div>
                        </th>
                        {comparedColleges.map((college) => {
                          const targetId = getItemId(college);
                          return (
                            <th key={targetId} className="compare-college-header-cell">
                              <div className="compare-col-card-inner">
                                <div className="compare-col-media">
                                  <img
                                    src={college.thumbnailImage || FALLBACK_COLLEGE_IMAGE}
                                    alt={college.collegeName}
                                    onError={(e) => {
                                      e.currentTarget.onerror = null;
                                      e.currentTarget.src = FALLBACK_COLLEGE_IMAGE;
                                    }}
                                  />
                                  <button
                                    type="button"
                                    className="btn-compare-col-remove"
                                    onClick={() => handleRemoveFromCompare(targetId)}
                                  >
                                    Remove ✕
                                  </button>
                                </div>

                                <h3 className="compare-col-name">{college.collegeName}</h3>
                                <div className="compare-col-loc">
                                  📍 {college.city}, {college.state}
                                </div>

                                <div className="compare-col-tags">
                                  {(college.institutionType || college.collegeType) && (
                                    <span className="cmp-tag cmp-tag-green">
                                      {college.institutionType || college.collegeType}
                                    </span>
                                  )}
                                  {college.naacGrade && (
                                    <span className="cmp-tag cmp-tag-blue">
                                      NAAC {college.naacGrade}
                                    </span>
                                  )}
                                  {college.approvedBy && (
                                    <span className="cmp-tag cmp-tag-purple">
                                      {college.approvedBy}
                                    </span>
                                  )}
                                </div>

                                <div className="compare-col-actions">
                                  <Link
                                    to={`/colleges/${targetId}`}
                                    state={{ college }}
                                    className="btn-cmp-primary"
                                  >
                                    View Details ↗
                                  </Link>
                                </div>
                              </div>
                            </th>
                          );
                        })}
                      </tr>
                    </thead>

                    <tbody>
                      <tr>
                        <td className="compare-row-label">🏛️ College Type</td>
                        {comparedColleges.map((c) => (
                          <td key={getItemId(c)}>
                            {c.institutionType || c.collegeType || '—'}
                          </td>
                        ))}
                      </tr>
                      <tr>
                        <td className="compare-row-label">🎓 Affiliation</td>
                        {comparedColleges.map((c) => (
                          <td key={getItemId(c)}>
                            {c.affiliation || 'Anna University'}
                          </td>
                        ))}
                      </tr>
                      <tr>
                        <td className="compare-row-label">🏅 NAAC Accreditation</td>
                        {comparedColleges.map((c) => (
                          <td key={getItemId(c)}>{c.naacGrade || '—'}</td>
                        ))}
                      </tr>
                      <tr>
                        <td className="compare-row-label">✅ Approved By</td>
                        {comparedColleges.map((c) => (
                          <td key={getItemId(c)}>{c.approvedBy || 'AICTE'}</td>
                        ))}
                      </tr>
                      <tr>
                        <td className="compare-row-label">📅 Established Year</td>
                        {comparedColleges.map((c) => (
                          <td key={getItemId(c)}>{c.establishedYear || '—'}</td>
                        ))}
                      </tr>
                      <tr>
                        <td className="compare-row-label">📚 Total Courses</td>
                        {comparedColleges.map((c) => (
                          <td key={getItemId(c)}>
                            {c.totalCourses || c.coursesCount || '—'}
                          </td>
                        ))}
                      </tr>
                      <tr>
                        <td className="compare-row-label">👥 Student Intake</td>
                        {comparedColleges.map((c) => (
                          <td key={getItemId(c)}>
                            {c.totalSeats ? `${c.totalSeats}+` : '—'}
                          </td>
                        ))}
                      </tr>
                      <tr>
                        <td className="compare-row-label">💼 Average Placement</td>
                        {comparedColleges.map((c) => (
                          <td key={getItemId(c)}>{c.averagePackage || '—'}</td>
                        ))}
                      </tr>
                      <tr>
                        <td className="compare-row-label">🏆 Highest Package</td>
                        {comparedColleges.map((c) => (
                          <td key={getItemId(c)}>{c.highestPackage || '—'}</td>
                        ))}
                      </tr>
                      <tr>
                        <td className="compare-row-label">💰 Annual Tuition</td>
                        {comparedColleges.map((c) => (
                          <td key={getItemId(c)}>{formatFeeRange(c)}</td>
                        ))}
                      </tr>
                      <tr>
                        <td className="compare-row-label">⭐ Review Rating</td>
                        {comparedColleges.map((c) => (
                          <td key={getItemId(c)}>
                            <strong>★ {c.rating || 'N/A'}</strong> ({c.reviewCount || 0} Reviews)
                          </td>
                        ))}
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              {keyTakeaways.length > 0 && (
                <div className="compare-takeaways-bar">
                  <div className="takeaways-title">
                    <span className="takeaways-bolt">⚡</span>
                    <span>Key Takeaways</span>
                  </div>
                  <div className="takeaways-pills">
                    {keyTakeaways.map((note, idx) => (
                      <span key={idx} className="takeaway-pill">
                        ✓ {note}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : wishlistItems.length === 0 ? (
            <div className="wishlist-empty-state">
              <div className="empty-bookmark-visual">
                <svg width="68" height="68" viewBox="0 0 24 28" fill="none">
                  <path
                    d="M 4.5 3 C 4.5 1.9 5.4 1 6.5 1 H 17.5 C 18.6 1 19.5 1.9 19.5 3 V 26 L 12 20.8 L 4.5 26 Z"
                    stroke="#94a3b8"
                    strokeWidth="2"
                    fill="#f1f5f9"
                  />
                  <line x1="16.5" y1="4.8" x2="16.5" y2="8.6" stroke="#94a3b8" strokeWidth="2" strokeLinecap="round" />
                </svg>
              </div>
              <h2>Your wishlist is empty</h2>
              <p>You haven’t saved any colleges or courses yet. Click the heart icon on any card to shortlist it here.</p>
              <Link to="/colleges" className="btn-explore-colleges">
                Explore Colleges →
              </Link>
            </div>
          ) : (
            <div className="wishlist-cards-grid">
              {wishlistItems.map((item, idx) => {
                const targetId = getItemId(item) || `wl_item_${idx}`;
                const course = isCourseItem(item);

                if (course) {
                  const courseTitle = getCourseTitle(item);
                  const courseCollege = getCourseCollegeName(item);
                  const courseImg = getCourseImage(item);
                  const courseFee = getCourseFeeText(item);
                  const parentCollegeId = item.collegeId || item.parentCollegeId || '';

                  return (
                    <div key={targetId} className="wishlist-card-item">
                      <div className="card-media-wrapper">
                        <img
                          src={courseImg}
                          alt={courseTitle}
                          className="card-media-img"
                          loading="lazy"
                          onError={(e) => {
                            e.currentTarget.onerror = null;
                            e.currentTarget.src = FALLBACK_COURSE_IMAGE;
                          }}
                        />
                        <div className="card-media-overlay">
                          <div className="card-overlay-left">
                            <span className="inst-badge-floating">COURSE</span>
                          </div>

                          <button
                            type="button"
                            className="btn-remove-bookmark"
                            onClick={() => handleRemoveItem(getItemId(item))}
                            title="Remove from Wishlist"
                          >
                            ✕
                          </button>
                        </div>
                      </div>

                      <div className="card-details-body">
                        <div className="card-meta-line">
                          <span className="loc-text">
                            {courseCollege ? `🏛️ ${courseCollege}` : '📚 Course'}
                          </span>
                          <span className="saved-date-tag">Saved {item.savedAt || 'Recently'}</span>
                        </div>

                        <h3 className="card-college-name">{courseTitle}</h3>

                        <div className="card-badges-strip">
                          {item.duration && (
                            <span className="seats-badge">⏱️ {item.duration}</span>
                          )}
                          {(item.degree || item.level || item.stream) && (
                            <span className="estd-badge">
                              {item.degree || item.level || item.stream}
                            </span>
                          )}
                        </div>

                        <div className="card-fee-divider">
                          <div className="fee-stacked">
                            <span className="fee-lbl">COURSE FEE</span>
                            <span className="fee-amt">{courseFee}</span>
                          </div>
                        </div>

                        <div className="card-action-dual">
                          <Link
                            to={parentCollegeId ? `/colleges/${parentCollegeId}` : '/courses'}
                            state={{ course: item }}
                            className="btn-card-details"
                          >
                            {parentCollegeId ? 'College Info' : 'View Course'}
                          </Link>
                          <Link
                            to="/courses"
                            state={{ course: item }}
                            className="btn-card-courses"
                          >
                            All Courses
                          </Link>
                        </div>
                      </div>
                    </div>
                  );
                }

                // College card (supports Compare Colleges checkbox up to MAX_COMPARE)
                const college = item;
                const isSelected = selectedCompareIds.includes(targetId);
                const isSelectionMaxed =
                  !isSelected && selectedCompareIds.length >= MAX_COMPARE;

                return (
                  <div
                    key={targetId}
                    className={`wishlist-card-item ${isSelected ? 'is-compare-selected' : ''}`}
                  >
                    <div className="card-media-wrapper">
                      <img
                        src={college.thumbnailImage || FALLBACK_COLLEGE_IMAGE}
                        alt={college.collegeName}
                        className="card-media-img"
                        loading="lazy"
                        onError={(e) => {
                          e.currentTarget.onerror = null;
                          e.currentTarget.src = FALLBACK_COLLEGE_IMAGE;
                        }}
                      />
                      <div className="card-media-overlay">
                        <div className="card-overlay-left">
                          <label
                            className={`card-compare-checkbox ${isSelectionMaxed ? 'is-disabled' : ''}`}
                            title={
                              isSelectionMaxed
                                ? 'Compare up to 5 colleges at a time'
                                : 'Select college to compare'
                            }
                          >
                            <input
                              type="checkbox"
                              checked={isSelected}
                              disabled={isSelectionMaxed}
                              onChange={() => handleToggleCompare(targetId)}
                            />
                          </label>
                          {(college.institutionType || college.collegeType) && (
                            <span className="inst-badge-floating">
                              {college.institutionType || college.collegeType}
                            </span>
                          )}
                        </div>

                        <button
                          type="button"
                          className="btn-remove-bookmark"
                          onClick={() => handleRemoveItem(targetId)}
                          title="Remove from Wishlist"
                        >
                          ✕
                        </button>
                      </div>
                    </div>

                    <div className="card-details-body">
                      <div className="card-meta-line">
                        <span className="loc-text">
                          📍 {[college.city, college.state].filter(Boolean).join(', ') || 'India'}
                        </span>
                        <span className="saved-date-tag">Saved {college.savedAt || 'Recently'}</span>
                      </div>

                      <h3 className="card-college-name">{college.collegeName}</h3>

                      <div className="card-badges-strip">
                        <span className="rating-badge">
                          ★ {college.rating || 'N/A'} ({college.reviewCount || 0})
                        </span>
                        {college.totalSeats && (
                          <span className="seats-badge">👥 {college.totalSeats}+ Seats</span>
                        )}
                        {college.establishedYear && (
                          <span className="estd-badge">Estd {college.establishedYear}</span>
                        )}
                      </div>

                      <div className="card-fee-divider">
                        <div className="fee-stacked">
                          <span className="fee-lbl">ANNUAL TUITION</span>
                          <span className="fee-amt">{formatFeeRange(college)}</span>
                        </div>
                      </div>

                      <div className="card-action-dual">
                        <Link
                          to={`/colleges/${targetId}`}
                          state={{ college }}
                          className="btn-card-details"
                        >
                          View Details
                        </Link>
                        <Link
                          to={`/colleges/${targetId}/courses`}
                          state={{ college }}
                          className="btn-card-courses"
                        >
                          View Courses
                        </Link>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </main>

      {/* Custom Clear All Confirmation Modal */}
      {showClearConfirm && (
        <div
          className="wl-confirm-overlay"
          onClick={() => setShowClearConfirm(false)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="wl-confirm-title"
        >
          <div className="wl-confirm-card" onClick={(e) => e.stopPropagation()}>
            <div className="wl-confirm-icon-wrap" aria-hidden="true">
              🗑️
            </div>
            <h3 id="wl-confirm-title" className="wl-confirm-title">
              Clear All Shortlisted Items?
            </h3>
            <p className="wl-confirm-desc">
              This will remove all <strong>{wishlistItems.length}</strong> saved{' '}
              {wishlistItems.length === 1 ? 'item' : 'items'} from your wishlist. You can
              always shortlist them again later.
            </p>
            <div className="wl-confirm-actions">
              <button
                type="button"
                className="btn-wl-confirm-cancel"
                onClick={() => setShowClearConfirm(false)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn-wl-confirm-danger"
                onClick={handleConfirmClearAll}
              >
                Yes, Clear All
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}