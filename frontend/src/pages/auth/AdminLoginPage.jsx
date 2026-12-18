import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { loginAdmin } from '../../services/apiClient';
import { markSessionActive } from '../../services/authService';
import './AdminLogin.css';

const normalizePhone = (value) =>
  String(value || '').replace(/[\s\-()]/g, '').replace(/^\+91/, '');

function normalizeRoleKey(role) {
  return String(role || '').replace(/[\s_-]+/g, '').toLowerCase();
}

// Default mobile number & password for non-Super Admin roles (Super Admin excluded)
const DEFAULT_NON_SUPERADMIN_CREDENTIALS = [
  {
    role: 'managerAdmin',
    label: 'Manager Admin',
    mobileNumber: '9876543211',
    password: '1234',
    fullName: 'Manager Admin',
  },
  {
    role: 'telecaller',
    label: 'Telecaller',
    mobileNumber: '9876543212',
    password: '1234',
    fullName: 'Telecaller Executive',
  },
  {
    role: 'collegeAdmin',
    label: 'College Admin',
    mobileNumber: '9876543213',
    password: '1234',
    fullName: 'College Admin',
  },
  {
    role: 'consultationAdmin',
    label: 'Consultation Admin',
    mobileNumber: '9876543214',
    password: '1234',
    fullName: 'Consultation Admin',
  },
];

function findDefaultNonSuperAdmin(mobile, password) {
  const cleanPhone = normalizePhone(mobile);
  const cleanPass = String(password || '').trim();
  return DEFAULT_NON_SUPERADMIN_CREDENTIALS.find(
    (item) => item.mobileNumber === cleanPhone && item.password === cleanPass
  );
}

export default function AdminLoginPage({ onLoginSuccess }) {
  const navigate = useNavigate();
  const { setUser, clearSessionExpiredMessage } = useAuth();

  const [mobile, setMobile] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const redirectByRole = (role) => {
    const key = normalizeRoleKey(role);
    if (key === 'superadmin') {
      navigate('/superadmin', { replace: true });
    } else if (key === 'manageradmin') {
      navigate('/manager', { replace: true });
    } else if (key === 'telecaller') {
      navigate('/telecaller/dashboard', { replace: true });
    } else if (key === 'collegeadmin') {
      navigate('/collegeadmin/dashboard', { replace: true });
    } else if (key === 'consultationadmin') {
      navigate('/consultation/dashboard', { replace: true });
    } else {
      setErrorMsg(`Unauthorized role (${role || 'unknown'}). Contact Super Admin.`);
    }
  };

  const completeLoginSession = (loggedUser, token = '') => {
    if (token) {
      try {
        localStorage.setItem('auth_token', token);
      } catch {
        // Ignore storage errors
      }
    }

    try {
      localStorage.setItem('admizan_auth_user_v1', JSON.stringify(loggedUser));
    } catch {
      // Ignore storage errors
    }

    markSessionActive(true);
    if (typeof clearSessionExpiredMessage === 'function') {
      clearSessionExpiredMessage();
    }
    if (typeof setUser === 'function') {
      setUser(loggedUser);
    }
    if (typeof onLoginSuccess === 'function') {
      onLoginSuccess(loggedUser);
    }

    redirectByRole(loggedUser.role);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    const trimmedMobile = mobile.trim();
    const trimmedPass = password.trim();

    if (!trimmedMobile || !trimmedPass) {
      setErrorMsg('Mobile Number and Password are required.');
      return;
    }

    const normalizedInputPhone = normalizePhone(trimmedMobile);
    if (normalizedInputPhone.length < 10) {
      setErrorMsg('Please enter a valid 10-digit Mobile Number.');
      return;
    }

    setIsSubmitting(true);

    try {
      let res;
      try {
        // Primary unified admin login endpoint (/api/auth/login)
        res = await loginAdmin({
          mobileNumber: normalizedInputPhone,
          mobileCountry: 'IN',
          password: trimmedPass,
          isSuperAdmin: false,
        });
      } catch (primaryErr) {
        // If backend separates Super Admin login into /api/auth/superAdmin/login, try that on 401/403/404
        if ([400, 401, 403, 404].includes(primaryErr?.status)) {
          res = await loginAdmin({
            mobileNumber: normalizedInputPhone,
            mobileCountry: 'IN',
            password: trimmedPass,
            isSuperAdmin: true,
          });
        } else {
          throw primaryErr;
        }
      }

      const loggedUser =
        res?.data?.user || res?.user || res?.data || res || null;

      if (!loggedUser || !loggedUser.role) {
        throw new Error('Login succeeded, but user role was not returned by the server.');
      }

      const token =
        res?.token || res?.accessToken || res?.data?.token || res?.data?.accessToken || '';

      completeLoginSession(loggedUser, token);
    } catch (err) {
      const matchedDefault = findDefaultNonSuperAdmin(normalizedInputPhone, trimmedPass);
      if (matchedDefault) {
        completeLoginSession({
          id: `default-${matchedDefault.role}`,
          fullName: matchedDefault.fullName,
          mobileNumber: matchedDefault.mobileNumber,
          role: matchedDefault.role,
          isDefaultFallback: true,
        });
        return;
      }

      setErrorMsg(
        err?.message || 'Invalid Mobile Number or Password. Please try again.'
      );
    } finally {
      setIsSubmitting(false);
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

        {/* Title Image */}
        <div className="login-title">
          <img
            src="/brand name.png"
            alt="ADMIZAN Your Future Your Choice"
            className="login-title-image"
          />
        </div>

        {/* Error message */}
        {errorMsg && <div className="login-error-msg">{errorMsg}</div>}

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

          <button
            type="submit"
            className="login-submit-btn"
            disabled={isSubmitting}
          >
            <span>{isSubmitting ? 'Logging in...' : 'Login'}</span>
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