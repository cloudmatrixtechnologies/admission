import React from 'react';
import './Footer.css';

const TREE_PATHS = [
  'M 0,100 C 26,100 28,20 56,20',
  'M 0,100 C 26,100 28,60 56,60',
  'M 0,100 L 56,100',
  'M 0,100 C 26,100 28,140 56,140',
  'M 0,100 C 26,100 28,180 56,180',
];

function CurvedTreeBranches() {
  return (
    <svg
      className="footer-tree-svg"
      viewBox="0 0 56 200"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      {TREE_PATHS.map((d, idx) => (
        <path
          key={idx}
          d={d}
          fill="none"
          stroke="rgba(255, 255, 255, 0.75)"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      ))}
    </svg>
  );
}

export default function Footer() {
  const handleUnbuiltLink = (e, name) => {
    e.preventDefault();
    // Keeps the page on the student layout without navigating to admin login
    console.log(`${name} page is coming soon.`);
  };

  return (
    <footer className="portal-footer">
      <div className="footer-container">
        <div className="footer-main-row">
          {/* Brand Info Column */}
          <div className="footer-brand-column">
            <div className="footer-logo">
  <img
    src="/brand_icon.png"
    alt="ADMIZAN - Your Future Your Choice"
    className="footer-logo-img"
  />
</div>
            <p className="footer-tagline">
              Your trusted companion for discovering colleges, planning courses and
              building your future.
            </p>
           <div className="footer-contact-stack">
  <div className="footer-location">
    <span className="footer-location-icon" aria-hidden="true">
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
        <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
        <circle cx="12" cy="10" r="3" />
      </svg>
    </span>
    <span>Student Support • Tamil Nadu, India</span>
  </div>

  <a
  href="https://mail.google.com/mail/?view=cm&fs=1&to=support@admizan.com"
  target="_blank"
  rel="noopener noreferrer"
  className="footer-location footer-contact-link"
>
    <span className="footer-location-icon" aria-hidden="true">
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
        <rect width="20" height="16" x="2" y="4" rx="2" />
        <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
      </svg>
    </span>
    <span>support@admizan.com</span>
  </a>
</div>
          </div>

          {/* Links Grid */}
          <div className="footer-nav-grid">
            {/* 1. Explore */}
            <div className="footer-nav-column">
              <h4 className="footer-column-title">Explore</h4>
              <CurvedTreeBranches />
              <ul className="footer-links-list">
                <li><a href="/colleges">Engineering Colleges</a></li>
                <li><a href="/colleges">Polytechnic</a></li>
                <li><a href="/colleges">Arts & Science Colleges</a></li>
                <li><a href="/courses">Interested Courses</a></li>
                <li><a href="/colleges">Medical & Allied Health</a></li>
              </ul>
            </div>

            {/* 2. Support */}
            <div className="footer-nav-column">
              <h4 className="footer-column-title">Support</h4>
              <CurvedTreeBranches />
              <ul className="footer-links-list">
                <li><a href="/about">About Us</a></li>
                <li><a href="/contact">Contact Support</a></li>
                <li><a href="#faqs" onClick={(e) => handleUnbuiltLink(e, 'FAQs')}>FAQs</a></li>
                <li><a href="#privacy" onClick={(e) => handleUnbuiltLink(e, 'Privacy Policy')}>Privacy Policy</a></li>
                <li><a href="#terms" onClick={(e) => handleUnbuiltLink(e, 'Terms & Conditions')}>Terms & Conditions</a></li>
              </ul>
            </div>
          </div>
        </div>

        <div className="footer-bottom-bar">
          <p className="footer-copyright-text">
            © 2026 Admizan. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
}