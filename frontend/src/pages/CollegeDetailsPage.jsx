// src/pages/CollegeDetailsPage.jsx
import React, { useState, useEffect, useCallback } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import WishlistAuthModal from '../components/auth/WishlistAuthModal';
import { useAuth } from '../context/AuthContext';
import { getCollegeById } from '../services/collegeService';
import {
  getStudentWishlist,
  addCollegeToWishlist,
  removeCollegeFromWishlist,
} from '../services/wishlistService';
import { createApplication } from '../services/applicationService';
import './CollegeDetailsPage.css';

const getCollegeId = (college) =>
  college?._id || college?.collegeId || college?.id || '';

const getCollegeImage = (college) =>
  college?.coverImageUrl ||
  college?.coverImage ||
  college?.thumbnailImageUrl ||
  college?.thumbnailImage ||
  null;

export default function CollegeDetailsPage({ onWishlistUpdate }) {
  const { collegeId: routeCollegeId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();

  const { user, isAuthenticated, loadingAuth } = useAuth();

  const studentId =
    user?.studentId ||
    user?.student?._id ||
    user?.studentProfileId ||
    user?.studentProfile?._id ||
    user?._id ||
    user?.id ||
    '';

  const stateCollege = location.state?.college || null;

  const [college, setCollege] = useState(stateCollege);
  const [loading, setLoading] = useState(!stateCollege);
  const [error, setError] = useState('');

  const [isWishlisted, setIsWishlisted] = useState(false);
  const [wishlistBusy, setWishlistBusy] = useState(false);
  const [isWishlistAuthOpen, setIsWishlistAuthOpen] = useState(false);
  const [pendingAction, setPendingAction] = useState(null); // 'wishlist' | 'apply' | null

  const [selectedCourseId, setSelectedCourseId] = useState('');
  const [applying, setApplying] = useState(false);
  const [statusModal, setStatusModal] = useState({ title: '', message: '' });

  const targetId = getCollegeId(college) || routeCollegeId || '';

  const syncWishlistState = useCallback(
    async (resolvedCollegeId) => {
      if (!isAuthenticated || !studentId) {
        setIsWishlisted(false);
        if (onWishlistUpdate) onWishlistUpdate(0);
        return;
      }

      try {
        const res = await getStudentWishlist(studentId);
        const list = Array.isArray(res?.wishlist) ? res.wishlist : [];
        const savedIds = new Set(
          list
            .filter((item) => item?.college)
            .map((item) => getCollegeId(item.college))
            .filter(Boolean)
        );
        if (onWishlistUpdate) onWishlistUpdate(savedIds.size);
        if (resolvedCollegeId) {
          setIsWishlisted(savedIds.has(resolvedCollegeId));
        }
      } catch {
        // Keep current UI state on transient fetch error
      }
    },
    [isAuthenticated, studentId, onWishlistUpdate]
  );

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [routeCollegeId]);

  useEffect(() => {
    let active = true;

    async function loadCollege() {
      if (!routeCollegeId) return;

      if (!stateCollege) {
        setLoading(true);
      }
      setError('');

      try {
        const res = await getCollegeById(routeCollegeId);
        const data = res?.data || res;
        if (active && data) {
          setCollege(data);
          const courses = Array.isArray(data.coursesOffered) ? data.coursesOffered : [];
          if (courses.length > 0) {
            const firstId = courses[0]?.course?._id || courses[0]?.course || courses[0]?._id || '';
            setSelectedCourseId((prev) => prev || firstId);
          }
        }
      } catch (err) {
        if (active && !stateCollege) {
          setError(err?.message || 'Unable to load college details.');
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadCollege();
    return () => {
      active = false;
    };
  }, [routeCollegeId, stateCollege]);

  useEffect(() => {
    if (!loadingAuth) {
      syncWishlistState(targetId);
    }
  }, [loadingAuth, targetId, syncWishlistState]);

  const commitWishlistToggle = async (forceAdd = false) => {
    if (!studentId || !targetId || wishlistBusy) return;
    if (forceAdd && isWishlisted) return;

    setWishlistBusy(true);
    try {
      if (isWishlisted && !forceAdd) {
        await removeCollegeFromWishlist(studentId, targetId);
        setIsWishlisted(false);
      } else {
        await addCollegeToWishlist(studentId, targetId);
        setIsWishlisted(true);
      }
      await syncWishlistState(targetId);
    } catch (err) {
      setStatusModal({
        title: 'Wishlist Update Failed',
        message: err?.message || 'Could not update your wishlist.',
      });
    } finally {
      setWishlistBusy(false);
    }
  };

  const handleToggleHeart = () => {
    if (!targetId) return;

    if (!isAuthenticated || !studentId) {
      setPendingAction('wishlist');
      setIsWishlistAuthOpen(true);
      return;
    }

    commitWishlistToggle(false);
  };

  const submitApplication = async () => {
    const courses = Array.isArray(college?.coursesOffered) ? college.coursesOffered : [];
    const fallbackCourseId =
      courses[0]?.course?._id || courses[0]?.course || courses[0]?._id || '';
    const courseIdToUse = selectedCourseId || fallbackCourseId;

    if (!targetId || !courseIdToUse) {
      setStatusModal({
        title: 'Course Required',
        message: 'No active course is available to apply for on this college yet.',
      });
      return;
    }

    setApplying(true);
    try {
      await createApplication({ collegeId: targetId, courseId: courseIdToUse });
      setStatusModal({
        title: 'Application Submitted',
        message: `Your application for ${college?.collegeName || 'this college'} has been saved.`,
      });
    } catch (err) {
      setStatusModal({
        title: 'Unable to Apply',
        message: err?.message || 'Could not submit application.',
      });
    } finally {
      setApplying(false);
    }
  };

  const handleApplyClick = () => {
    if (!isAuthenticated || !studentId) {
      setPendingAction('apply');
      setIsWishlistAuthOpen(true);
      return;
    }

    submitApplication();
  };

  const handleAuthComplete = async () => {
    const action = pendingAction;
    setIsWishlistAuthOpen(false);
    setPendingAction(null);

    await syncWishlistState(targetId);

    if (action === 'wishlist') {
      await commitWishlistToggle(true);
    } else if (action === 'apply') {
      await submitApplication();
    }
  };

  if (loading) {
    return (
      <div className="college-details-page">
        <div className="details-centered-wrapper">
          <p>Loading college details...</p>
        </div>
      </div>
    );
  }

  if (error || !college) {
    return (
      <div className="college-details-page">
        <div className="details-centered-wrapper">
          <h2>College Not Found</h2>
          <p>{error || 'The requested college could not be found.'}</p>
          <button type="button" className="btn-back-colleges" onClick={() => navigate('/colleges')}>
            Back to Colleges
          </button>
        </div>
      </div>
    );
  }

  const heroImage = getCollegeImage(college);
  const locationLabel = [college.district || college.city, college.state]
    .filter(Boolean)
    .join(', ');
  const coursesOffered = Array.isArray(college.coursesOffered) ? college.coursesOffered : [];
  const facilities = Array.isArray(college.facilities) ? college.facilities : [];

  return (
    <div className="college-details-page">
      {/* Top Hero */}
      <section className="details-hero-section">
        {heroImage && (
          <img
            src={heroImage}
            alt={college.collegeName}
            className="details-hero-bg"
            onError={(e) => {
              e.currentTarget.style.display = 'none';
            }}
          />
        )}
        <div className="details-hero-overlay">
          <div className="details-centered-wrapper">
            <nav className="details-breadcrumb">
              <Link to="/">Home</Link>
              <span>/</span>
              <Link to="/colleges">Colleges</Link>
              <span>/</span>
              <span>{college.collegeName}</span>
            </nav>

            <div className="details-hero-row">
              <div>
                <h1 className="details-title">{college.collegeName}</h1>
                {locationLabel && (
                  <p className="details-location">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
                      <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
                      <circle cx="12" cy="10" r="3" />
                    </svg>
                    <span>{locationLabel}</span>
                  </p>
                )}
              </div>

              <div className="details-hero-actions">
                <button
                  type="button"
                  className={`details-heart-btn ${isWishlisted ? 'active' : ''}`}
                  onClick={handleToggleHeart}
                  disabled={wishlistBusy}
                  aria-label="Save college to wishlist"
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill={isWishlisted ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" aria-hidden="true">
                    <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
                  </svg>
                  <span>{isWishlisted ? 'Saved' : 'Wishlist'}</span>
                </button>

                <button
                  type="button"
                  className="details-apply-btn"
                  onClick={handleApplyClick}
                  disabled={applying}
                >
                  {applying ? 'Applying...' : 'Apply Now'}
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Stat Metric Counters */}
      <section className="details-stats-section">
        <div className="details-centered-wrapper stats-grid">
          <div className="stat-card">
            <span className="stat-icon" aria-hidden="true">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                <circle cx="9" cy="7" r="4" />
                <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
                <path d="M16 3.13a4 4 0 0 1 0 7.75" />
              </svg>
            </span>
            <div className="stat-text">
              <span className="stat-number">{college.totalStudents || '—'}</span>
              <span className="stat-label">Total Enrolled Students</span>
            </div>
          </div>

          <div className="stat-card">
            <span className="stat-icon" aria-hidden="true">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                <path d="M22 10v6M2 10l10-5 10 5-10 5z" />
                <path d="M6 12v5c3 3 9 3 12 0v-5" />
              </svg>
            </span>
            <div className="stat-text">
              <span className="stat-number">{college.facultyCount || '—'}</span>
              <span className="stat-label">Qualified Faculty</span>
            </div>
          </div>

          <div className="stat-card">
            <span className="stat-icon" aria-hidden="true">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 21h18" />
                <path d="M5 21V10l7-5 7 5v11" />
                <path d="M9 21v-6h6v6" />
              </svg>
            </span>
            <div className="stat-text">
              <span className="stat-number">{college.totalDepartments || '—'}</span>
              <span className="stat-label">Academic Departments</span>
            </div>
          </div>

          <div className="stat-card highlight">
            <span className="stat-icon" aria-hidden="true">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="9" />
                <circle cx="12" cy="12" r="5" />
                <circle cx="12" cy="12" r="1.5" />
              </svg>
            </span>
            <div className="stat-text">
              <span className="stat-number">Placements</span>
              <span className="stat-label">{college.placementSupport || '—'}</span>
            </div>
          </div>
        </div>
      </section>

      {/* Overview & Facilities */}
      <section className="details-body-section">
        <div className="details-centered-wrapper">
          <h2 className="cvd-sec-title">
            <span className="cvd-sec-icon" aria-hidden="true">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 21h18" />
                <path d="M5 21V10l7-5 7 5v11" />
                <path d="M9 21v-6h6v6" />
              </svg>
            </span>
            Facilities &amp; Highlights
          </h2>

          {college.description && <p className="details-description">{college.description}</p>}

          {facilities.length > 0 && (
            <div className="details-facilities-list">
              {facilities.map((item, idx) => (
                <span key={idx} className="facility-chip">
                  {typeof item === 'string' ? item : item?.name}
                </span>
              ))}
            </div>
          )}

          {coursesOffered.length > 0 && (
            <div className="details-courses-box">
              <h3>Courses Offered</h3>
              <select
                value={selectedCourseId}
                onChange={(e) => setSelectedCourseId(e.target.value)}
                className="course-select-input"
              >
                {coursesOffered.map((item, idx) => {
                  const id = item?.course?._id || item?.course || item?._id || String(idx);
                  const label =
                    item?.courseName || item?.course?.courseName || item?.name || `Course ${idx + 1}`;
                  return (
                    <option key={id} value={id}>
                      {label}
                    </option>
                  );
                })}
              </select>
            </div>
          )}
        </div>
      </section>

      <WishlistAuthModal
        isOpen={isWishlistAuthOpen}
        onClose={() => {
          setIsWishlistAuthOpen(false);
          setPendingAction(null);
        }}
        pendingCollege={college}
        onRegistrationComplete={handleAuthComplete}
      />

      {statusModal.message && (
        <div className="sp-modal-overlay" onClick={() => setStatusModal({ title: '', message: '' })}>
          <div className="sp-modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="sp-modal-header">
              <h3 className="sp-preview-title">{statusModal.title}</h3>
              <button
                type="button"
                className="sp-modal-close"
                onClick={() => setStatusModal({ title: '', message: '' })}
              >
                ✕
              </button>
            </div>
            <p className="sp-preview-body">{statusModal.message}</p>
            <div className="sp-modal-footer">
              <button
                type="button"
                className="btn-sp-save"
                onClick={() => setStatusModal({ title: '', message: '' })}
              >
                OK
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}