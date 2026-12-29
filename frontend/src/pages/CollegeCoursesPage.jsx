// src/pages/CollegeCoursesPage.jsx
import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { useParams, Link, useLocation } from 'react-router-dom';
import { getCollegeById } from '../services/collegeService';
import './CollegeCoursesPage.css';

function normalizeCourses(rawCourses = []) {
  if (!Array.isArray(rawCourses)) return [];
  return rawCourses.map((c, idx) => ({
    id: c._id || c.id || `course_${idx}`,
    name: c.courseName || c.name || 'Untitled Course',
    code: c.courseCode || c.code || '',
    level: c.courseLevel || c.level || 'Other',
    duration: c.duration || '—',
    semesters: c.semesters || null,
    seats: c.seats ?? null,
    annualFee: c.annualFee ?? null,
    eligibility: c.eligibility || '—',
    careerScope: c.careerScope || '',
  }));
}

export default function CollegeCoursesPage() {
  const { collegeId } = useParams();
  const location = useLocation();

  const initialCollege = location.state?.college || null;
  const [collegeData, setCollegeData] = useState(initialCollege);
  const [loading, setLoading] = useState(!initialCollege);
  const [error, setError] = useState('');

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedLevel, setSelectedLevel] = useState('ALL');
  const [sortBy, setSortBy] = useState('name-asc');
  const [viewMode, setViewMode] = useState('grid');

  const fetchCollege = useCallback(async () => {
    if (!collegeId) {
      setError('Invalid college ID.');
      setLoading(false);
      return;
    }

    setLoading(true);
    setError('');
    try {
      const response = await getCollegeById(collegeId);
      const data = response?.data || response?.college || null;
      if (!data) {
        setCollegeData(null);
        setError('College not found.');
        return;
      }
      setCollegeData({
        ...data,
        collegeId: data.collegeId || data._id || data.id || collegeId,
      });
    } catch (err) {
      if (!initialCollege) {
        setCollegeData(null);
      }
      setError(err?.message || 'Unable to load college courses from server.');
    } finally {
      setLoading(false);
    }
  }, [collegeId, initialCollege]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    fetchCollege();
  }, [collegeId, fetchCollege]);

  const courses = useMemo(
    () => normalizeCourses(collegeData?.coursesOffered || collegeData?.courses || []),
    [collegeData]
  );

  const availableLevels = useMemo(() => {
    const levels = new Set(courses.map((c) => c.level).filter(Boolean));
    return ['ALL', ...Array.from(levels)];
  }, [courses]);

  const filteredCourses = useMemo(() => {
    return courses
      .filter((c) => {
        const q = searchTerm.toLowerCase();
        const matchesSearch =
          c.name.toLowerCase().includes(q) ||
          c.code.toLowerCase().includes(q) ||
          (c.careerScope && c.careerScope.toLowerCase().includes(q));

        const matchesLevel = selectedLevel === 'ALL' || c.level === selectedLevel;
        return matchesSearch && matchesLevel;
      })
      .sort((a, b) => {
        if (sortBy === 'fee-asc') return (Number(a.annualFee) || 0) - (Number(b.annualFee) || 0);
        if (sortBy === 'fee-desc') return (Number(b.annualFee) || 0) - (Number(a.annualFee) || 0);
        if (sortBy === 'seats-desc') return (Number(b.seats) || 0) - (Number(a.seats) || 0);
        return a.name.localeCompare(b.name);
      });
  }, [courses, searchTerm, selectedLevel, sortBy]);

  if (loading && !collegeData) {
    return (
      <div className="college-courses-wrapper" style={{ padding: '120px 24px', textAlign: 'center' }}>
        <p style={{ color: '#475569', fontWeight: 600 }}>Loading college courses...</p>
      </div>
    );
  }

  if (!collegeData) {
    return (
      <div className="college-courses-wrapper" style={{ padding: '120px 24px', textAlign: 'center' }}>
        <h2>Unable to load courses</h2>
        <p style={{ color: '#64748b', marginBottom: '20px' }}>{error || 'College not found.'}</p>
        <div style={{ display: 'flex', gap: '12px', justifyContent: 'center' }}>
          <button type="button" className="btn-clear-search" onClick={fetchCollege}>
            Retry
          </button>
          <Link to="/colleges" className="btn-back-overview">
            ← Back to Colleges
          </Link>
        </div>
      </div>
    );
  }

  const resolvedId = collegeData.collegeId || collegeData._id || collegeData.id || collegeId;
  const locationLabel = [collegeData.city, collegeData.state].filter(Boolean).join(', ');

  return (
    <div className="college-courses-wrapper">
      {/* Clean Top Header Bar */}
      <section className="courses-clean-header">
        <div className="header-inner-container">
          <div className="breadcrumbs-line">
            <Link to="/" className="b-link">Home</Link>
            <span className="b-sep">/</span>
            <Link to="/colleges" className="b-link">Colleges</Link>
            <span className="b-sep">/</span>
            <Link to={`/colleges/${resolvedId}`} className="b-link">{collegeData.collegeName}</Link>
            <span className="b-sep">/</span>
            <span className="b-curr">Academic Courses</span>
          </div>

          <div className="header-info-strip">
            <div className="header-title-box">
              <h1 className="header-college-heading">{collegeData.collegeName}</h1>
              <div className="header-sub-meta">
                {(collegeData.institutionType || collegeData.collegeType) && (
                  <>
                    <span className="inst-badge">
                      {collegeData.institutionType || collegeData.collegeType}
                    </span>
                    <span className="dot-sep">•</span>
                  </>
                )}
                <span className="count-text">{courses.length} Approved Programs</span>
                {locationLabel && (
                  <>
                    <span className="dot-sep">•</span>
                    <span className="loc-text">📍 {locationLabel}</span>
                  </>
                )}
              </div>
            </div>

            <Link to={`/colleges/${resolvedId}`} className="btn-back-overview">
              ← View Full Profile
            </Link>
          </div>
        </div>
      </section>

      {/* Interactive Control Bar */}
      <section className="courses-controls-strip">
        <div className="controls-inner-container">
          <div className="level-filter-pills">
            {availableLevels.map((lvl) => (
              <button
                key={lvl}
                type="button"
                className={`level-pill-btn ${selectedLevel === lvl ? 'active' : ''}`}
                onClick={() => setSelectedLevel(lvl)}
              >
                {lvl === 'ALL' ? 'All Degrees' : `${lvl} Programs`}
                <span className="count-badge">
                  {lvl === 'ALL'
                    ? courses.length
                    : courses.filter((c) => c.level === lvl).length}
                </span>
              </button>
            ))}
          </div>

          <div className="search-and-sort-group">
            <div className="course-search-field">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
              <input
                type="text"
                placeholder="Search branch, degree code..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>

            <div className="course-sort-select">
              <label>Sort:</label>
              <select value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
                <option value="name-asc">Course Name (A-Z)</option>
                <option value="fee-asc">Tuition: Low to High</option>
                <option value="fee-desc">Tuition: High to Low</option>
                <option value="seats-desc">Highest Seats Intake</option>
              </select>
            </div>

            <div className="view-mode-toggle">
              <button
                type="button"
                className={`btn-view-toggle ${viewMode === 'grid' ? 'active' : ''}`}
                onClick={() => setViewMode('grid')}
                title="Grid Cards"
              >
                ⊞
              </button>
              <button
                type="button"
                className={`btn-view-toggle ${viewMode === 'table' ? 'active' : ''}`}
                onClick={() => setViewMode('table')}
                title="Detailed Table"
              >
                ☰
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Catalog Workspace */}
      <main className="courses-main-workspace">
        <div className="workspace-inner-container">
          {filteredCourses.length === 0 ? (
            <div className="courses-empty-alert">
              <h3>
                {courses.length === 0
                  ? 'No courses listed for this college yet'
                  : 'No academic programs match your criteria'}
              </h3>
              <p>
                {courses.length === 0
                  ? 'Check back later for updated program listings.'
                  : 'Try clearing your search keyword or switching the degree tier filter.'}
              </p>
              {(searchTerm || selectedLevel !== 'ALL') && (
                <button
                  type="button"
                  className="btn-clear-search"
                  onClick={() => {
                    setSearchTerm('');
                    setSelectedLevel('ALL');
                  }}
                >
                  Clear All Filters
                </button>
              )}
            </div>
          ) : viewMode === 'grid' ? (
            <div className="courses-cards-grid">
              {filteredCourses.map((course) => (
                <div key={course.id} className="course-card-tile">
                  <div className="course-tile-top">
                    <div className="tile-badges">
                      <span className="tier-badge">{course.level}</span>
                      {course.code && <span className="code-badge">{course.code}</span>}
                    </div>
                    {course.seats !== null && (
                      <span className="seats-indicator">👥 {course.seats} Seats</span>
                    )}
                  </div>

                  <h3 className="course-tile-title">{course.name}</h3>

                  <div className="course-meta-tags">
                    <span className="m-tag">⏱ {course.duration}</span>
                    {course.semesters && (
                      <span className="m-tag">📚 {course.semesters} Semesters</span>
                    )}
                    <span className="m-tag">🏛 Full-time</span>
                  </div>

                  <div className="course-info-panel eligibility">
                    <span className="panel-title">ELIGIBILITY REQUIREMENTS</span>
                    <p className="panel-content">{course.eligibility}</p>
                  </div>

                  {course.careerScope && (
                    <div className="course-info-panel careers">
                      <span className="panel-title">CAREER OPPORTUNITIES</span>
                      <p className="panel-content">{course.careerScope}</p>
                    </div>
                  )}

                  <div className="course-tile-footer">
                    <div className="fee-stacked">
                      <span className="fee-sub">ANNUAL TUITION</span>
                      <span className="fee-val">
                        {course.annualFee ? `₹${Number(course.annualFee).toLocaleString()}` : '—'}
                      </span>
                    </div>

                    <a
                      href="#inquire"
                      className="btn-course-inquire"
                      onClick={(e) => {
                        e.preventDefault();
                        alert(`Inquiry sent for ${course.name} at ${collegeData.collegeName}`);
                      }}
                    >
                      Enquire Admission
                    </a>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="courses-table-container">
              <table className="courses-data-table">
                <thead>
                  <tr>
                    <th>Degree & Branch</th>
                    <th>Level</th>
                    <th>Duration</th>
                    <th>Intake</th>
                    <th>Annual Tuition</th>
                    <th>Eligibility Criteria</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredCourses.map((c) => (
                    <tr key={c.id}>
                      <td className="col-course-title">
                        <strong>{c.name}</strong>
                        {c.code && <span className="code-text">{c.code}</span>}
                      </td>
                      <td><span className="tier-badge">{c.level}</span></td>
                      <td>{c.duration}</td>
                      <td><strong>{c.seats !== null ? `${c.seats} Seats` : '—'}</strong></td>
                      <td className="col-fee">
                        {c.annualFee ? `₹${Number(c.annualFee).toLocaleString()}` : '—'}
                      </td>
                      <td className="col-eligibility">{c.eligibility}</td>
                      <td>
                        <button
                          type="button"
                          className="btn-table-inquire"
                          onClick={() => alert(`Inquiry recorded for ${c.name}`)}
                        >
                          Enquire
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}