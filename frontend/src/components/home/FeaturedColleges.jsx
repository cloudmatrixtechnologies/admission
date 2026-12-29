// src/components/home/FeaturedColleges.jsx
import React from 'react';
import CollegeCard from './CollegeCard';
import CollegeCardSkeleton from './CollegeCardSkeleton';
import './FeaturedColleges.css';

export default function FeaturedColleges({
  colleges = [],
  selectedStream = '',
  loading = false,
  error = '',
  onRetry,
  onToggleWishlist,
}) {
  const hasColleges = Array.isArray(colleges) && colleges.length > 0;

  return (
    <section className="featured-colleges-section">
      <div className="section-title-wrap">
        <div>
          <h2>
            {selectedStream
              ? `Top ${selectedStream} Colleges in Tamil Nadu`
              : 'Top Colleges in Tamil Nadu'}
          </h2>
          <p>
            {selectedStream
              ? `Showing verified institutions offering ${selectedStream} programs`
              : 'Discover accredited universities, government, and autonomous colleges'}
          </p>
        </div>
        <a href="/colleges" className="section-view-all">View All Colleges →</a>
      </div>

      <div className="colleges-grid-container">
        {loading ? (
          [...Array(6)].map((_, index) => <CollegeCardSkeleton key={index} />)
        ) : error ? (
          <div className="no-colleges-found-box" style={{ gridColumn: '1 / -1' }}>
            <span className="no-colleges-icon">⚠️</span>
            <h4>Unable to load colleges</h4>
            <p>{error}</p>
            {onRetry && (
              <button type="button" className="btn-reset-search" onClick={onRetry}>
                Retry
              </button>
            )}
          </div>
        ) : hasColleges ? (
          colleges.slice(0, 12).map((college) => (
  <CollegeCard
    key={college._id || college.id || college.collegeId}
    college={{
      ...college,
      collegeId: college.collegeId || college._id || college.id,
      thumbnailImage:
        college.thumbnailImageUrl || college.thumbnailImage || null,
      coverImage: college.coverImageUrl || college.coverImage || null,
    }}
    onToggleWishlist={onToggleWishlist}
  />
))
        ) : (
          <div className="no-colleges-found-box" style={{ gridColumn: '1 / -1' }}>
            <span className="no-colleges-icon" aria-hidden="true">
  <svg
    width="36"
    height="36"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <circle cx="11" cy="11" r="7" />
<line x1="21" y1="21" x2="16.65" y2="16.65" />
  </svg>
</span>
            <h4>
              {selectedStream
                ? `No ${selectedStream} colleges published yet`
                : 'No colleges published yet'}
            </h4>
            <p>Check back soon or explore another category.</p>
          </div>
        )}
      </div>
    </section>
  );
}