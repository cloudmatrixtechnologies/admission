// src/pages/CoursesPage.jsx
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { getCourses } from '../services/courseService';
import './CoursesPage.css';

const COURSE_CATEGORIES = [
  {
    id: 'Engineering',
    label: 'Engineering',
    accentColor: '#2563eb',
    bgColor: '#eff6ff',
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="12" cy="12" r="3" />
        <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
      </svg>
    ),
  },
  {
    id: 'Arts & Science',
    label: 'Arts & Science',
    accentColor: '#7c3aed',
    bgColor: '#f5f3ff',
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M3 21h18M3 10h18M5 10v11M19 10v11M9 10v11M15 10v11M12 2L2 7h20L12 2z" />
      </svg>
    ),
  },
  {
    id: 'Paramedical',
    label: 'Paramedical',
    accentColor: '#059669',
    bgColor: '#ecfdf5',
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M12 5v14M5 12h14" />
      </svg>
    ),
  },
  {
    id: 'Diploma',
    label: 'Diploma',
    accentColor: '#0284c7',
    bgColor: '#f0f9ff',
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
        <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
      </svg>
    ),
  },
  {
    id: 'Polytechnic',
    label: 'Polytechnic',
    accentColor: '#4f46e5',
    bgColor: '#eef2ff',
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="4" y="4" width="16" height="16" rx="2" />
        <path d="M9 9h6M9 13h6M9 17h4" />
      </svg>
    ),
  },
  {
    id: 'ITI',
    label: 'ITI',
    accentColor: '#ea580c',
    bgColor: '#fff7ed',
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" />
      </svg>
    ),
  },
];

const getCourseId = (course) =>
  course?._id || course?.courseId || course?.id || '';

export default function CoursesPage() {
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedLevel, setSelectedLevel] = useState('');
  const [showAllCourses, setShowAllCourses] = useState(true);

  const fetchCourses = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await getCourses();
      const list = Array.isArray(response?.courses)
  ? response.courses
  : Array.isArray(response?.data)
    ? response.data
    : Array.isArray(response)
      ? response
      : [];
      setCourses(list.filter((c) => !c.status || c.status === 'active'));
    } catch (err) {
      setCourses([]);
      setError(err?.message || 'Unable to load courses from server.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    fetchCourses();
  }, [fetchCourses]);

  const filteredCourses = useMemo(() => {
    return courses.filter((course) => {
      if (selectedCategory) {
        const cat = String(course.category || '').toLowerCase();
        if (cat !== selectedCategory.toLowerCase()) return false;
      }

      if (selectedLevel) {
        const lvl = String(course.level || course.courseLevel || '').toLowerCase();
        if (lvl !== selectedLevel.toLowerCase()) return false;
      }

      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        const matchName = String(course.courseName || '').toLowerCase().includes(q);
        const matchCode = String(course.courseCode || '').toLowerCase().includes(q);
        const matchCat = String(course.category || '').toLowerCase().includes(q);
        if (!matchName && !matchCode && !matchCat) return false;
      }

      return true;
    });
  }, [courses, selectedCategory, selectedLevel, searchQuery]);

  const visibleCourses = showAllCourses
    ? filteredCourses
    : filteredCourses.slice(0, 6);

  const handleResetFilters = () => {
    setSearchQuery('');
    setSelectedCategory('');
    setSelectedLevel('');
  };

  return (
    <div className="courses-page-container">
      {/* Top Banner */}
      <section className="courses-top-banner">
        <div className="courses-banner-inner">
          <nav className="courses-breadcrumbs" aria-label="Breadcrumb">
            <Link to="/" className="crumb-link">Home</Link>
            <span className="crumb-slash">/</span>
            <span className="crumb-current">Courses</span>
          </nav>
          <h1 className="courses-banner-title">Explore Courses</h1>
          <p className="courses-banner-subtitle">
            Browse active degree, diploma, paramedical, and ITI programs directly from our live catalog.
          </p>
        </div>
      </section>

      {/* Category Strip */}
      <section className="courses-category-strip">
        <div className="courses-category-inner">
          {COURSE_CATEGORIES.map((cat) => {
            const isSelected = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                className={`course-cat-pill ${isSelected ? 'active' : ''}`}
                onClick={() =>
                  setSelectedCategory((prev) => (prev === cat.id ? '' : cat.id))
                }
              >
                <span
                  className="course-cat-icon"
                  style={{
                    backgroundColor: isSelected ? 'rgba(255, 255, 255, 0.2)' : cat.bgColor,
                    color: isSelected ? '#ffffff' : cat.accentColor,
                  }}
                >
                  {cat.icon}
                </span>
                <span className="course-cat-label">{cat.label}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Search & Filter Controls */}
      <section className="courses-controls-section">
        <div className="courses-controls-inner">
          <input
            type="text"
            className="courses-search-input"
            placeholder="Search course name, code, or category..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />

          <select
            className="courses-level-select"
            value={selectedLevel}
            onChange={(e) => setSelectedLevel(e.target.value)}
            aria-label="Filter by course level"
          >
            <option value="">All Levels</option>
            <option value="UG">UG</option>
            <option value="PG">PG</option>
            <option value="Diploma">Diploma</option>
            <option value="ITI">ITI</option>
          </select>

          {(searchQuery || selectedCategory || selectedLevel) && (
            <button
              type="button"
              className="btn-courses-reset"
              onClick={handleResetFilters}
            >
              Reset
            </button>
          )}
        </div>
      </section>

      {/* Courses Grid */}
      <main className="courses-main-workspace">
        <div className="courses-workspace-inner">
          {loading ? (
            <div className="courses-state-box">
              <p>Loading courses...</p>
            </div>
          ) : error ? (
            <div className="courses-state-box">
              <h4>Unable to load courses</h4>
              <p>{error}</p>
              <button
                type="button"
                className="btn-courses-retry"
                onClick={fetchCourses}
              >
                Retry
              </button>
            </div>
          ) : visibleCourses.length === 0 ? (
            <div className="courses-state-box">
              <h4>No courses found</h4>
              <p>Try clearing your filters or searching with a different term.</p>
              <button
                type="button"
                className="btn-courses-retry"
                onClick={handleResetFilters}
              >
                Clear Filters
              </button>
            </div>
          ) : (
            <>
              <div className="courses-cards-grid">
                {visibleCourses.map((course) => {
                  const id = getCourseId(course);
                  const courseName = course.courseName || 'Unnamed Course';
                  return (
                    <article key={id} className="course-card">
                      <div className="course-card-top">
                        {course.category && (
                          <span className="course-badge-category">{course.category}</span>
                        )}
                        {course.courseCode && (
                          <span className="course-badge-code">{course.courseCode}</span>
                        )}
                      </div>

                      <h3 className="course-card-title">{courseName}</h3>

                      {course.description && (
                        <p className="course-card-desc">{course.description}</p>
                      )}

                      <div className="course-card-meta">
                        {(course.level || course.courseLevel) && (
                          <span>{course.level || course.courseLevel}</span>
                        )}
                        {course.duration && (
  <span>
    {course.duration} {Number(course.duration) === 1 ? 'Year' : 'Years'}
  </span>
)}
                      </div>

                      <div className="course-card-actions">
                        <Link
                          to={`/colleges?course=${encodeURIComponent(courseName)}`}
                          className="btn-course-colleges"
                        >
                          View Colleges →
                        </Link>
                      </div>
                    </article>
                  );
                })}
              </div>

              {filteredCourses.length > 6 && (
                <div className="courses-toggle-wrap">
                  <button
                    type="button"
                    className="btn-toggle-courses"
                    onClick={() => setShowAllCourses((prev) => !prev)}
                  >
                    {showAllCourses
                      ? 'Show Top 6 ↑'
                      : `View All (${filteredCourses.length}) →`}
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </main>
    </div>
  );
}