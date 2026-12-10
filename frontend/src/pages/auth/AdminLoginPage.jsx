import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import './AdminLogin.css';

// 5 Admin Roles Dummy Credentials
const MOCK_CREDENTIALS = [
  { mobile: '9876543210', password: '1234', role: 'SUPER_ADMIN' },
  { mobile: '9876543211', password: '1234', role: 'MANAGER_ADMIN' },
  { mobile: '9876543212', password: '1234', role: 'TELECALLER' },
  { mobile: '9876543213', password: '1234', role: 'COLLEGE_ADMIN' },
  { mobile: '9876543214', password: '1234', role: 'CONSULTATION_ADMIN' },
];

const normalizePhone = (value) => value.replace(/[\s\-()]/g, '').replace(/^\+91/, '');

export default function AdminLoginPage({ onLoginSuccess }) {
  const navigate = useNavigate();
  const [mobile, setMobile] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    setErrorMsg('');

    const trimmedMobile = mobile.trim();
    const trimmedPass = password.trim();

    if (!trimmedMobile || !trimmedPass) {
      setErrorMsg('Mobile Number matrum Password enter pannavum');
      return;
    }

    const normalizedInputPhone = normalizePhone(trimmedMobile);

    // Check credentials (mobile number match)
    const foundUser = MOCK_CREDENTIALS.find(
      (acc) =>
        normalizePhone(acc.mobile) === normalizedInputPhone &&
        acc.password === trimmedPass
    );

    if (foundUser) {
      if (onLoginSuccess) {
        onLoginSuccess(foundUser);
      }

      // Role-based Navigation
      if (foundUser.role === 'SUPER_ADMIN') {
        navigate('/superadmin');
      } else if (foundUser.role === 'MANAGER_ADMIN') {
        navigate('/manager');
      } else if (foundUser.role === 'TELECALLER') {
        navigate('/telecaller/dashboard');
      } else if (foundUser.role === 'COLLEGE_ADMIN') {
        navigate('/college-admin/dashboard');
      } else if (foundUser.role === 'CONSULTATION_ADMIN') {
        navigate('/consultation/dashboard');
      } else {
        alert(`Logged in as ${foundUser.role}`);
      }
    } else {
      setErrorMsg('Invalid Mobile Number or Password!');
    }
  };

  return (
    <div className="login-viewport">
      <div className="login-card">
        {/* Direct Image from Public Folder */}
        <div className="login-brand-container">
          <img
            src="/brand_logo.png"
            alt="Admission Brand Logo"
            className="login-brand-image"
          />
        </div>

        {/* Title Image (replaces "Admizan Panel" text) */}
        <div className="login-title">
          <img
            src="/brand name.png"
            alt="ADMIZAN Your Future Your Choice"
            className="login-title-image"
          />
        </div>

        {/* Error message */}
        {errorMsg && (
          <div className="login-error-msg">
            {errorMsg}
          </div>
        )}

        {/* Form Fields */}
        <form onSubmit={handleSubmit} className="login-form">
          <div className="login-field">
            <label className="login-label">Mobile Number</label>
            <div className="login-input-wrapper">
              <span className="login-input-icon">
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
                  <circle cx="12" cy="7" r="4" />
                </svg>
              </span>
              <input
                type="tel"
                value={mobile}
                onChange={(e) => setMobile(e.target.value)}
                placeholder="Enter mobile number"
                className="login-input"
                required
              />
            </div>
          </div>

          <div className="login-field">
            <label className="login-label">Password</label>
            <div className="login-input-wrapper">
              <span className="login-input-icon">
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
                  <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                </svg>
              </span>
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                className="login-input has-toggle"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="login-toggle-btn"
                aria-label="Toggle password visibility"
              >
                {showPassword ? (
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="m15 18-.722-3.25" />
                    <path d="M2 8a10.645 10.645 0 0 0 20 0" />
                    <path d="m20 15-1.726-2.05" />
                    <path d="m4 15 1.726-2.05" />
                    <path d="m9 18 .722-3.25" />
                  </svg>
                ) : (
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
                    <circle cx="12" cy="12" r="3" />
                  </svg>
                )}
              </button>
            </div>
          </div>

          <div className="login-forgot-wrapper">
            <a
              href="#forgot"
              onClick={(e) => {
                e.preventDefault();
                navigate('/forgot-password');
              }}
              className="login-forgot-link"
            >
              Forgot Password?
            </a>
          </div>

          <button type="submit" className="login-submit-btn">
            <span>Login</span>
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#ffffff"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M5 12h14" />
              <path d="m12 5 7 7-7 7" />
            </svg>
          </button>
        </form>
      </div>
    </div>
  );
}