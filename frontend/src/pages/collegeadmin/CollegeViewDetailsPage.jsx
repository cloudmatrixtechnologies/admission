import React from 'react';
import './CollegeViewDetailsPage.css';

export default function CollegeViewDetailsPage({
  collegeData,
  onEditCollege,
  onBackToDashboard,
}) {
  const data = collegeData || {};
  const courses = Array.isArray(data.courses) ? data.courses : [];
  const placement = data.placementData || {};
  const recruiters = Array.isArray(placement.recruiters) ? placement.recruiters : [];
  const stats = Array.isArray(placement.placementStats) ? placement.placementStats : [];
  const facilitiesObj = data.facilitiesData?.campusFacilities || data.facilities || {};
  const highlightsObj = data.facilitiesData?.highlights || {};
  const achievements = Array.isArray(data.facilitiesData?.achievements)
    ? data.facilitiesData.achievements
    : [];
  const coverImage = data.imagesData?.coverImage || data.coverImageUrl || '';
  const gallery = Array.isArray(data.imagesData?.galleryImages)
    ? data.imagesData.galleryImages
    : [];

  const activeFacilities = Object.entries(facilitiesObj)
    .filter(([, enabled]) => Boolean(enabled))
    .map(([key]) =>
      key
        .replace(/([A-Z])/g, ' $1')
        .replace(/^./, (s) => s.toUpperCase())
    );

  const activeHighlights = Object.entries(highlightsObj)
    .filter(([, enabled]) => Boolean(enabled))
    .map(([key]) =>
      key
        .replace(/([A-Z])/g, ' $1')
        .replace(/^./, (s) => s.toUpperCase())
    );

  return (
    <div className="cvd-container">
      {/* Top Action Header */}
      <div className="cvd-top-bar">
        <div>
          <span className="cvd-saved-badge">✓ Saved College Profile</span>
          <h1 className="cvd-main-title">
            {data.collegeName || 'College View Details'}
          </h1>
          <p className="cvd-sub-meta">
            Code: <strong>{data.collegeCode || 'N/A'}</strong> •{' '}
            {data.collegeType || 'Private'} •{' '}
            {data.affiliatedUniversity || 'University'} •{' '}
            {data.collegeLocation || 'Location'}
          </p>
        </div>

        <div className="cvd-header-btns">
          {typeof onBackToDashboard === 'function' && (
            <button
              type="button"
              onClick={onBackToDashboard}
              className="cvd-secondary-btn"
            >
              ← Dashboard
            </button>
          )}
          <button
            type="button"
            onClick={() => (onEditCollege ? onEditCollege() : null)}
            className="cvd-edit-btn"
          >
            <span>✎</span>
            <span>Edit College Details</span>
          </button>
        </div>
      </div>

      {/* Cover Banner */}
      {coverImage && (
        <div className="cvd-banner-wrap">
          <img src={coverImage} alt={data.collegeName || 'College Cover'} className="cvd-banner-img" />
        </div>
      )}

      {/* 1. College Information */}
      <section className="cvd-card">
        <h2 className="cvd-sec-title">🏛️ College Information</h2>
        <div className="cvd-info-grid">
          <div className="cvd-kv">
            <span>Established Year</span>
            <strong>{data.establishedYear || '-'}</strong>
          </div>
          <div className="cvd-kv">
            <span>Approved By</span>
            <strong>{data.approvedBy || '-'}</strong>
          </div>
          <div className="cvd-kv">
            <span>Phone</span>
            <strong>{data.collegePhone || '-'}</strong>
          </div>
          <div className="cvd-kv">
            <span>Official Email</span>
            <strong>{data.officialEmail || '-'}</strong>
          </div>
          <div className="cvd-kv">
            <span>Website</span>
            <strong>{data.website || '-'}</strong>
          </div>
          <div className="cvd-kv">
            <span>Full Address</span>
            <strong>{data.fullAddress || '-'}</strong>
          </div>
        </div>
        {data.shortDescription && (
          <p className="cvd-desc-text">{data.shortDescription}</p>
        )}
      </section>

      {/* 2. Courses Offered */}
      <section className="cvd-card">
        <h2 className="cvd-sec-title">🎓 Courses Offered ({courses.length})</h2>
        <div className="cvd-table-wrap">
          <table className="cvd-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Degree / Program</th>
                <th>Course Name</th>
                <th>Duration</th>
                <th>Seats</th>
                <th>Fee</th>
              </tr>
            </thead>
            <tbody>
              {courses.map((c, idx) => (
                <tr key={c.id || idx}>
                  <td>{idx + 1}</td>
                  <td><strong>{c.degree}</strong></td>
                  <td>{c.courseName}</td>
                  <td>{c.duration}</td>
                  <td>{c.seats}</td>
                  <td className="cvd-fee-val">
                    {c.totalCourseFee
                      ? `₹${Number(c.totalCourseFee).toLocaleString('en-IN')} / ${
                          c.feeFrequency === 'Per Semester' ? 'Semester' : 'Year'
                        }`
                      : '-'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* 3. Placement Support */}
      <section className="cvd-card">
        <h2 className="cvd-sec-title">💼 Placement Support</h2>
        <div className="cvd-metrics-4">
          <div className="cvd-metric-box">
            <span>Placement Rate</span>
            <strong>{placement.placementRate ? `${placement.placementRate}%` : '-'}</strong>
          </div>
          <div className="cvd-metric-box">
            <span>Highest Package</span>
            <strong>{placement.highestPackage ? `${placement.highestPackage} LPA` : '-'}</strong>
          </div>
          <div className="cvd-metric-box">
            <span>Average Package</span>
            <strong>{placement.averagePackage ? `${placement.averagePackage} LPA` : '-'}</strong>
          </div>
          <div className="cvd-metric-box">
            <span>Students Placed (Last Year)</span>
            <strong>{placement.studentsPlacedLastYear || '-'}</strong>
          </div>
        </div>

        {recruiters.length > 0 && (
          <div className="cvd-sub-block">
            <h3 className="cvd-sub-heading">Top Recruiters</h3>
            <div className="cvd-pills-row">
              {recruiters.map((r) => (
                <span key={r.id || r.name} className="cvd-pill">
                  {r.name}
                </span>
              ))}
            </div>
          </div>
        )}

        {stats.length > 0 && (
          <div className="cvd-sub-block">
            <h3 className="cvd-sub-heading">Placement Statistics</h3>
            <div className="cvd-table-wrap">
              <table className="cvd-table">
                <thead>
                  <tr>
                    <th>Year</th>
                    <th>Registered</th>
                    <th>Placed</th>
                    <th>Rate</th>
                    <th>Highest</th>
                    <th>Average</th>
                  </tr>
                </thead>
                <tbody>
                  {stats.map((s) => (
                    <tr key={s.id || s.academicYear}>
                      <td><strong>{s.academicYear}</strong></td>
                      <td>{s.studentsRegistered}</td>
                      <td>{s.studentsPlaced}</td>
                      <td>{s.placementRate}</td>
                      <td>{s.highestPackage}</td>
                      <td>{s.averagePackage}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>

      {/* 4. Facilities & Sports Achievements */}
      <section className="cvd-card">
        <h2 className="cvd-sec-title">
  <span className="cvd-sec-icon" aria-hidden="true">
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M3 21h18" />
      <path d="M5 21V10l7-5 7 5v11" />
      <path d="M9 21v-6h6v6" />
    </svg>
  </span>
  Facilities &amp; Highlights
</h2>
        <div className="cvd-pills-row">
          {activeFacilities.map((f) => (
            <span key={f} className="cvd-pill green">
              ✓ {f}
            </span>
          ))}
          {activeHighlights.map((h) => (
            <span key={h} className="cvd-pill">
              ★ {h}
            </span>
          ))}
        </div>

        {achievements.length > 0 && (
          <div className="cvd-sub-block">
            <h3 className="cvd-sub-heading">Sports Achievements</h3>
            <div className="cvd-table-wrap">
              <table className="cvd-table">
                <thead>
                  <tr>
                    <th>Event</th>
                    <th>Achievement</th>
                    <th>Level</th>
                    <th>Year</th>
                  </tr>
                </thead>
                <tbody>
                  {achievements.map((a) => (
                    <tr key={a.id || a.event}>
                      <td><strong>{a.event}</strong></td>
                      <td>{a.achievement}</td>
                      <td>{a.level}</td>
                      <td>{a.year}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>

      {/* 5. College Gallery Images */}
      {gallery.length > 0 && (
        <section className="cvd-card">
          <h2 className="cvd-sec-title">🏞️ College Gallery ({gallery.length})</h2>
          <div className="cvd-gallery-grid">
            {gallery.map((g) => (
              <div key={g.id || g.url} className="cvd-gal-card">
                <img src={g.url} alt={g.caption || 'Gallery'} className="cvd-gal-img" />
                <div className="cvd-gal-cap">{g.caption}</div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}