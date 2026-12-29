// src/pages/WishlistPage.jsx
import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  getStudentWishlist,
  removeCollegeFromWishlist,
} from '../services/wishlistService';
import './WishlistPage.css';

const MAX_COMPARE = 5;

const getCollegeId = (college) =>
  college?._id || college?.collegeId || college?.id || '';

const getCollegeImage = (college) =>
  college?.thumbnailImageUrl ||
  college?.thumbnailImage ||
  college?.coverImageUrl ||
  college?.coverImage ||
  null;

const formatSavedDate = (isoDate) => {
  if (!isoDate) return '';
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
};

const formatFeeRange = (college) => {
  if (!college?.feeRange?.minFee) return '—';
  const min = `₹${Number(college.feeRange.minFee).toLocaleString()}`;
  const max = college.feeRange?.maxFee
    ? ` - ₹${Number(college.feeRange.maxFee).toLocaleString()}`
    : '';
  return `${min}${max}`;
};

export default function WishlistPage({ onWishlistUpdate }) {
  const { user, isAuthenticated, loadingAuth } = useAuth();

  // Resolve the active student profile ID from the authenticated user object
  const studentId =
    user?.studentId ||
    user?.student?._id ||
    user?.studentProfileId ||
    user?.studentProfile?._id ||
    user?._id ||
    user?.id ||
    '';

  const [wishlistItems, setWishlistItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [removingId, setRemovingId] = useState('');
  const [isClearingAll, setIsClearingAll] = useState(false);

  const [selectedCompareIds, setSelectedCompareIds] = useState([]);
  const [isCompareView, setIsCompareView] = useState(false);
  const [showClearConfirm, setShowClearConfirm] = useState(false);

  const fetchWishlist = useCallback(async () => {
    if (!isAuthenticated || !studentId) {
      setWishlistItems([]);
      setLoading(false);
      if (onWishlistUpdate) onWishlistUpdate(0);
      return;
    }

    setLoading(true);
    setError('');
    try {
      const response = await getStudentWishlist(studentId);
      const rawList = Array.isArray(response?.wishlist) ? response.wishlist : [];

      const normalized = rawList
        .filter((item) => item?.college)
        .map((item) => ({
          wishlistId: item.id || item._id,
          savedAt: formatSavedDate(item.createdAt),
          ...item.college,
          collegeId: getCollegeId(item.college),
        }));

      setWishlistItems(normalized);
      if (onWishlistUpdate) onWishlistUpdate(normalized.length);
    } catch (err) {
      setWishlistItems([]);
      setError(err?.message || 'Unable to load your wishlist from server.');
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, studentId, onWishlistUpdate]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    if (!loadingAuth) {
      fetchWishlist();
    }
  }, [loadingAuth, fetchWishlist]);

  // Keep selectedCompareIds strictly to colleges currently in wishlist
  useEffect(() => {
    const validIds = new Set(wishlistItems.map((c) => getCollegeId(c)));
    setSelectedCompareIds((prev) => {
      const filtered = prev.filter((id) => validIds.has(id));
      if (filtered.length < 2) {
        setIsCompareView(false);
      }
      return filtered.length === prev.length ? prev : filtered;
    });
  }, [wishlistItems]);

  // Remove a single college from MongoDB
  const handleRemoveItem = async (collegeId) => {
    if (!studentId || !collegeId || removingId) return;

    setRemovingId(collegeId);
    setError('');
    try {
      await removeCollegeFromWishlist(studentId, collegeId);
      setWishlistItems((prev) => {
        const updated = prev.filter((c) => getCollegeId(c) !== collegeId);
        if (onWishlistUpdate) onWishlistUpdate(updated.length);
        return updated;
      });
      setSelectedCompareIds((prev) => prev.filter((id) => id !== collegeId));
    } catch (err) {
      setError(err?.message || 'Failed to remove college from wishlist.');
    } finally {
      setRemovingId('');
    }
  };

  // Clear all saved colleges from MongoDB
  const handleConfirmClearAll = async () => {
    if (!studentId || wishlistItems.length === 0) return;

    setIsClearingAll(true);
    setError('');
    try {
      await Promise.all(
        wishlistItems.map((c) =>
          removeCollegeFromWishlist(studentId, getCollegeId(c))
        )
      );
      setWishlistItems([]);
      setSelectedCompareIds([]);
      setIsCompareView(false);
      setShowClearConfirm(false);
      if (onWishlistUpdate) onWishlistUpdate(0);
    } catch (err) {
      setError(err?.message || 'Failed to clear wishlist. Please try again.');
      await fetchWishlist();
    } finally {
      setIsClearingAll(false);
    }
  };

  const handleToggleCompare = (collegeId) => {
    setSelectedCompareIds((prev) => {
      if (prev.includes(collegeId)) {
        return prev.filter((id) => id !== collegeId);
      }
      if (prev.length >= MAX_COMPARE) return prev;
      return [...prev, collegeId];
    });
  };

  const handleToggleSelectAllCompare = () => {
    if (selectedCompareIds.length > 0) {
      setSelectedCompareIds([]);
      return;
    }
    const firstFiveIds = wishlistItems
      .slice(0, MAX_COMPARE)
      .map((item) => getCollegeId(item));
    setSelectedCompareIds(firstFiveIds);
  };

  const comparedColleges = useMemo(
    () =>
      wishlistItems.filter((item) =>
        selectedCompareIds.includes(getCollegeId(item))
      ),
    [wishlistItems, selectedCompareIds]
  );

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

    const withMinFee = comparedColleges.filter(
      (c) => c.feeRange?.minFee != null
    );
    if (withMinFee.length >= 2) {
      const lowestFee = [...withMinFee].sort(
        (a, b) => a.feeRange.minFee - b.feeRange.minFee
      )[0];
      notes.push(
        `${lowestFee.collegeName} has the lowest starting tuition (₹${Number(
          lowestFee.feeRange.minFee
        ).toLocaleString()}/yr)`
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
                {isCompareView ? 'Compare Colleges' : 'Shortlisted Colleges'}
              </h1>
              <p className="wishlist-subheading">
                {isCompareView
                  ? 'Detailed side-by-side comparison of your selected colleges.'
                  : 'Compare your saved colleges and plan your admission applications.'}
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
              isAuthenticated &&
              wishlistItems.length > 0 && (
                <button
                  type="button"
                  className="btn-clear-wishlist"
                  onClick={() => setShowClearConfirm(true)}
                  disabled={isClearingAll}
                >
                  Clear All ({wishlistItems.length})
                </button>
              )
            )}
          </div>
        </div>
      </section>

      {/* 2. Control Bar */}
      {!isCompareView && isAuthenticated && !loading && wishlistItems.length > 0 && (
        <section className="wishlist-controls-strip">
          <div className="wishlist-controls-container">
            <div className="wishlist-bar-left">
              <div className="saved-colleges-pill">
                <span className="saved-heart-icon" aria-hidden="true">♥</span>
                <span>Saved Colleges</span>
                <span className="saved-pill-count">{wishlistItems.length}</span>
              </div>

              <label className="compare-master-check">
                <input
                  type="checkbox"
                  checked={selectedCompareIds.length > 0}
                  onChange={handleToggleSelectAllCompare}
                />
                <span className="compare-master-title">Compare Colleges</span>
                <span className="compare-master-hint">
                  Select up to {MAX_COMPARE} at a time
                </span>
              </label>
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

      {/* 3. Main Workspace */}
      <main className="wishlist-main-workspace">
        <div className="wishlist-workspace-container">
          {loadingAuth || loading ? (
            <div className="wishlist-empty-state">
              <h2>Loading your wishlist...</h2>
              <p>Fetching your shortlisted colleges from the server.</p>
            </div>
          ) : !isAuthenticated ? (
            <div className="wishlist-empty-state">
              <h2>Sign in to view your wishlist</h2>
              <p>Your shortlisted colleges are saved securely to your student account.</p>
              <Link to="/login" className="btn-explore-colleges">
                Sign In →
              </Link>
            </div>
          ) : error && wishlistItems.length === 0 ? (
            <div className="wishlist-empty-state">
              <h2>Unable to load wishlist</h2>
              <p>{error}</p>
              <button
                type="button"
                className="btn-explore-colleges"
                onClick={fetchWishlist}
              >
                Retry
              </button>
            </div>
          ) : isCompareView && comparedColleges.length >= 2 ? (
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
                          const targetId = getCollegeId(college);
                          const collegeImg = getCollegeImage(college);
                          const locText = [
                            college.district || college.city,
                            college.state,
                          ]
                            .filter(Boolean)
                            .join(', ');
                          return (
                            <th key={targetId} className="compare-college-header-cell">
                              <div className="compare-col-card-inner">
                                <div className="compare-col-media">
                                  {collegeImg && (
                                    <img
                                      src={collegeImg}
                                      alt={college.collegeName}
                                      onError={(e) => {
                                        e.currentTarget.style.display = 'none';
                                      }}
                                    />
                                  )}
                                  <button
                                    type="button"
                                    className="btn-compare-col-remove"
                                    onClick={() => handleRemoveFromCompare(targetId)}
                                  >
                                    Remove ✕
                                  </button>
                                </div>

                                <h3 className="compare-col-name">{college.collegeName}</h3>
                                {locText && (
                                  <div className="compare-col-loc">📍 {locText}</div>
                                )}

                                <div className="compare-col-tags">
                                  {(college.category || college.collegeType) && (
                                    <span className="cmp-tag cmp-tag-green">
                                      {college.category || college.collegeType}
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
                        <td className="compare-row-label">🏛️ Category</td>
                        {comparedColleges.map((c) => (
                          <td key={getCollegeId(c)}>
                            {c.category || c.institutionType || c.collegeType || '—'}
                          </td>
                        ))}
                      </tr>
                      <tr>
                        <td className="compare-row-label">🎓 Affiliation</td>
                        {comparedColleges.map((c) => (
                          <td key={getCollegeId(c)}>
                            {c.affiliation || c.affiliatedUniversity || '—'}
                          </td>
                        ))}
                      </tr>
                      <tr>
                        <td className="compare-row-label">📍 District / State</td>
                        {comparedColleges.map((c) => (
                          <td key={getCollegeId(c)}>
                            {[c.district || c.city, c.state]
                              .filter(Boolean)
                              .join(', ') || '—'}
                          </td>
                        ))}
                      </tr>
                      <tr>
                        <td className="compare-row-label">🌐 Website</td>
                        {comparedColleges.map((c) => (
                          <td key={getCollegeId(c)}>
                            {c.website ? (
                              <a
                                href={c.website}
                                target="_blank"
                                rel="noreferrer"
                                className="b-link"
                              >
                                Visit Site ↗
                              </a>
                            ) : (
                              '—'
                            )}
                          </td>
                        ))}
                      </tr>
                      <tr>
                        <td className="compare-row-label">💰 Annual Tuition</td>
                        {comparedColleges.map((c) => (
                          <td key={getCollegeId(c)}>{formatFeeRange(c)}</td>
                        ))}
                      </tr>
                      <tr>
                        <td className="compare-row-label">⭐ Review Rating</td>
                        {comparedColleges.map((c) => (
                          <td key={getCollegeId(c)}>
                            <strong>★ {c.rating || '—'}</strong> ({c.reviewCount || 0} Reviews)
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
                  <line
                    x1="16.5"
                    y1="4.8"
                    x2="16.5"
                    y2="8.6"
                    stroke="#94a3b8"
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                </svg>
              </div>
              <h2>Your wishlist is empty</h2>
              <p>You haven’t saved any colleges yet. Click the heart icon on any college to shortlist it here.</p>
              <Link to="/colleges" className="btn-explore-colleges">
                Explore Colleges →
              </Link>
            </div>
          ) : (
            <>
              {error && (
                <p style={{ color: '#e11d48', marginBottom: '12px', fontWeight: 600 }}>
                  {error}
                </p>
              )}
              <div className="wishlist-cards-grid">
                {wishlistItems.map((college) => {
                  const targetId = getCollegeId(college);
                  const collegeImg = getCollegeImage(college);
                  const locText = [
                    college.district || college.city,
                    college.state,
                  ]
                    .filter(Boolean)
                    .join(', ');
                  const isSelected = selectedCompareIds.includes(targetId);
                  const isSelectionMaxed =
                    !isSelected && selectedCompareIds.length >= MAX_COMPARE;

                  return (
                    <div
                      key={targetId}
                      className={`wishlist-card-item ${isSelected ? 'is-compare-selected' : ''}`}
                    >
                      <div className="card-media-wrapper">
                        {collegeImg && (
                          <img
                            src={collegeImg}
                            alt={college.collegeName}
                            className="card-media-img"
                            loading="lazy"
                            onError={(e) => {
                              e.currentTarget.style.display = 'none';
                            }}
                          />
                        )}
                        <div className="card-media-overlay">
                          <div className="card-overlay-left">
                            <label
                              className={`card-compare-checkbox ${isSelectionMaxed ? 'is-disabled' : ''}`}
                              title={
                                isSelectionMaxed
                                  ? `Compare up to ${MAX_COMPARE} colleges at a time`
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
                            {(college.category || college.institutionType || college.collegeType) && (
                              <span className="inst-badge-floating">
                                {college.category || college.institutionType || college.collegeType}
                              </span>
                            )}
                          </div>

                          <button
                            type="button"
                            className="btn-remove-bookmark"
                            disabled={removingId === targetId}
                            onClick={() => handleRemoveItem(targetId)}
                            title="Remove from Wishlist"
                          >
                            {removingId === targetId ? '…' : '✕'}
                          </button>
                        </div>
                      </div>

                      <div className="card-details-body">
                        <div className="card-meta-line">
                          <span className="loc-text">
                            {locText ? `📍 ${locText}` : ''}
                          </span>
                          {college.savedAt && (
                            <span className="saved-date-tag">Saved {college.savedAt}</span>
                          )}
                        </div>

                        <h3 className="card-college-name">{college.collegeName}</h3>

                        <div className="card-badges-strip">
                          {college.affiliation && (
                            <span className="estd-badge">{college.affiliation}</span>
                          )}
                          {college.pincode && (
                            <span className="seats-badge">PIN {college.pincode}</span>
                          )}
                        </div>

                        {college.description && (
                          <div className="card-fee-divider">
                            <p
                              style={{
                                fontSize: '13px',
                                color: '#475569',
                                margin: 0,
                                display: '-webkit-box',
                                WebkitLineClamp: 2,
                                WebkitBoxOrient: 'vertical',
                                overflow: 'hidden',
                              }}
                            >
                              {college.description}
                            </p>
                          </div>
                        )}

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
            </>
          )}
        </div>
      </main>

      {/* Clear All Confirmation Modal */}
      {showClearConfirm && (
        <div
          className="wl-confirm-overlay"
          onClick={() => !isClearingAll && setShowClearConfirm(false)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="wl-confirm-title"
        >
          <div className="wl-confirm-card" onClick={(e) => e.stopPropagation()}>
            <div className="wl-confirm-icon-wrap" aria-hidden="true">
              🗑️
            </div>
            <h3 id="wl-confirm-title" className="wl-confirm-title">
              Clear All Shortlisted Colleges?
            </h3>
            <p className="wl-confirm-desc">
              This will remove all <strong>{wishlistItems.length}</strong> saved{' '}
              {wishlistItems.length === 1 ? 'college' : 'colleges'} from your account wishlist.
            </p>
            <div className="wl-confirm-actions">
              <button
                type="button"
                className="btn-wl-confirm-cancel"
                disabled={isClearingAll}
                onClick={() => setShowClearConfirm(false)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn-wl-confirm-danger"
                disabled={isClearingAll}
                onClick={handleConfirmClearAll}
              >
                {isClearingAll ? 'Clearing...' : 'Yes, Clear All'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}