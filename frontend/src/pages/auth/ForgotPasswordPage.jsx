import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { authApi } from '../../services/authService';
import './ForgotPassword.css';

export default function ForgotPasswordPage() {
  const navigate = useNavigate();

  // Step control: 'mobile' | 'otp' | 'reset'
  const [step, setStep] = useState('mobile');
  const [mobile, setMobile] = useState('');
  const [statusMsg, setStatusMsg] = useState({ type: '', text: '' });
  const [loading, setLoading] = useState(false);

  // OTP State & Refs
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [verificationToken, setVerificationToken] = useState('');
  const [resendCooldown, setResendCooldown] = useState(0);
  const inputRefs = useRef([]);

  // Reset Password State
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPass, setShowNewPass] = useState(false);
  const [showConfirmPass, setShowConfirmPass] = useState(false);

  // 60s Resend Cooldown Timer (Matches RESEND_COOLDOWN_MS = 60 * 1000)
  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setInterval(() => {
      setResendCooldown((prev) => prev - 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [resendCooldown]);

  // Step 1: Send OTP -> POST /api/auth/otp/request
  const handleSendOtp = async (e) => {
    if (e) e.preventDefault();
    setStatusMsg({ type: '', text: '' });

    const trimmedMobile = mobile.trim();
    if (!/^[6-9]\d{9}$/.test(trimmedMobile)) {
      setStatusMsg({
        type: 'error',
        text: 'Please enter a valid 10-digit Indian mobile number.',
      });
      return;
    }

    setLoading(true);
    try {
      await authApi.requestOtp({
        mobileNumber: trimmedMobile,
        mobileCountry: 'IN',
        purpose: 'passwordReset',
      });

      setStep('otp');
      setOtp(['', '', '', '', '', '']);
      setResendCooldown(60);
      setStatusMsg({
        type: 'success',
        text: `OTP sent successfully to +91 ${trimmedMobile}!`,
      });

      setTimeout(() => {
        inputRefs.current[0]?.focus();
      }, 100);
    } catch (error) {
      if (error?.status === 429 || error?.message?.includes('COOLDOWN')) {
        setStatusMsg({
          type: 'error',
          text: error?.message || 'Please wait 60 seconds before requesting another OTP.',
        });
      } else {
        setStatusMsg({
          type: 'error',
          text: error?.message || 'Unable to send OTP. Please try again.',
        });
      }
    } finally {
      setLoading(false);
    }
  };

  // Single OTP digit change (auto move to next box)
  const handleOtpChange = (index, value) => {
    if (!/^\d*$/.test(value)) return;

    const newOtp = [...otp];
    newOtp[index] = value.slice(-1);
    setOtp(newOtp);

    if (value && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  // Backspace navigation
  const handleOtpKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  // Step 2: Verify OTP -> POST /api/auth/otp/verify
  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setStatusMsg({ type: '', text: '' });

    const enteredOtp = otp.join('');
    if (!/^\d{6}$/.test(enteredOtp)) {
      setStatusMsg({ type: 'error', text: 'Please enter the complete 6-digit OTP.' });
      return;
    }

    setLoading(true);
    try {
      const data = await authApi.verifyOtp({
        mobileNumber: mobile.trim(),
        mobileCountry: 'IN',
        purpose: 'passwordReset',
        otp: enteredOtp,
      });

      const token =
        data?.verificationToken ||
        data?.token ||
        data?.data?.verificationToken ||
        data?.data?.token ||
        '';

      if (!token) {
        setStatusMsg({
          type: 'error',
          text: 'OTP verified, but verification token was missing in server response.',
        });
        return;
      }

      setVerificationToken(token);
      setStep('reset');
      setStatusMsg({
        type: 'success',
        text: 'OTP verified! Please enter your new password.',
      });
    } catch (error) {
      setStatusMsg({
        type: 'error',
        text: error?.message || 'Invalid or expired OTP. Please try again.',
      });
    } finally {
      setLoading(false);
    }
  };

  // Password validation matching resetPasswordSchema.mjs
  const validatePassword = (pwd) => {
    if (pwd.length < 8) return 'Password must contain at least 8 characters.';
    if (!/[A-Z]/.test(pwd)) return 'Password must contain an uppercase letter.';
    if (!/[a-z]/.test(pwd)) return 'Password must contain a lowercase letter.';
    if (!/[0-9]/.test(pwd)) return 'Password must contain a number.';
    if (!/[^A-Za-z0-9]/.test(pwd)) return 'Password must contain a special character.';
    return '';
  };

  // Step 3: Reset Password -> POST /api/auth/reset-password
  const handleResetPassword = async (e) => {
    e.preventDefault();
    setStatusMsg({ type: '', text: '' });

    const pwdError = validatePassword(newPassword);
    if (pwdError) {
      setStatusMsg({ type: 'error', text: pwdError });
      return;
    }

    if (newPassword !== confirmPassword) {
      setStatusMsg({ type: 'error', text: 'Passwords do not match.' });
      return;
    }

    setLoading(true);
    try {
      const data = await authApi.resetPassword({
        mobileNumber: mobile.trim(),
        mobileCountry: 'IN',
        verificationToken,
        newPassword,
        confirmPassword,
      });

      setStatusMsg({
        type: 'success',
        text: data?.message || 'Password reset successfully. Please log in again.',
      });

      setTimeout(() => {
        navigate('/login');
      }, 1500);
    } catch (error) {
      setStatusMsg({
        type: 'error',
        text:
          error?.message ||
          'Invalid or expired verification. Please verify your mobile number again.',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fp-viewport">
      {/* Carta Centrale Bianca */}
      <div className="fp-card">
        {/* Brand Logo Header */}
        <div
          className="fp-brand-header"
          style={{
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            marginBottom: '12px',
          }}
        >
          <img
            src="/brand name.png"
            alt="ADMIZAN Your Future Your Choice"
            className="fp-brand-logo"
            style={{
              width: '100%',
              maxWidth: '240px',
              height: 'auto',
              objectFit: 'contain',
              display: 'block',
            }}
          />
        </div>

        <h5 className="fp-heading">
          {step === 'reset' ? 'Reset Password' : 'Forgot Password?'}
        </h5>
        <p className="fp-desc">
          {step === 'mobile' &&
            "Enter your registered mobile number and we'll send you an OTP to reset your password."}
          {step === 'otp' && `Enter the 6-digit OTP sent to +91 ${mobile}`}
          {step === 'reset' && 'Create a strong new password for your account.'}
        </p>

        {statusMsg.text && (
          <div className={`fp-alert ${statusMsg.type}`}>{statusMsg.text}</div>
        )}

        {/* STEP 1: MOBILE NUMBER */}
        {step === 'mobile' && (
          <form onSubmit={handleSendOtp} className="fp-form">
            <label className="fp-label">Mobile Number</label>
            <div className="fp-input-wrapper">
              <span className="fp-input-icon">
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
                  <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
                </svg>
              </span>
              <input
                type="tel"
                maxLength={10}
                value={mobile}
                onChange={(e) => setMobile(e.target.value.replace(/\D/g, ''))}
                placeholder="Enter your registered mobile number"
                className="fp-input"
                required
                disabled={loading}
              />
            </div>

            <button type="submit" className="fp-submit-btn" disabled={loading}>
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#ffffff"
                strokeWidth="2.3"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <line x1="22" y1="2" x2="11" y2="13" />
                <polygon points="22 2 15 22 11 13 2 9 22 2" />
              </svg>
              <span>{loading ? 'Sending...' : 'Send OTP'}</span>
            </button>
          </form>
        )}

        {/* STEP 2: 6-DIGIT OTP */}
        {step === 'otp' && (
          <form onSubmit={handleVerifyOtp} className="fp-form">
            <label className="fp-label" style={{ textAlign: 'center' }}>
              Enter OTP
            </label>
            <div className="fp-otp-container">
              {otp.map((digit, index) => (
                <input
                  key={index}
                  ref={(el) => (inputRefs.current[index] = el)}
                  type="text"
                  inputMode="numeric"
                  maxLength={1}
                  value={digit}
                  onChange={(e) => handleOtpChange(index, e.target.value)}
                  onKeyDown={(e) => handleOtpKeyDown(index, e)}
                  className="fp-otp-box"
                  disabled={loading}
                />
              ))}
            </div>

            <button
              type="submit"
              className="fp-submit-btn"
              style={{ marginBottom: '14px' }}
              disabled={loading}
            >
              <span>{loading ? 'Verifying...' : 'Verify OTP'}</span>
            </button>

            <div className="fp-resend-row">
              <button
                type="button"
                className="fp-resend-btn"
                disabled={resendCooldown > 0 || loading}
                onClick={() => handleSendOtp()}
              >
                {resendCooldown > 0 ? `Resend OTP in ${resendCooldown}s` : 'Resend OTP'}
              </button>
              <button
                type="button"
                className="fp-resend-btn"
                disabled={loading}
                onClick={() => {
                  setStep('mobile');
                  setOtp(['', '', '', '', '', '']);
                  setStatusMsg({ type: '', text: '' });
                }}
              >
                Change Number
              </button>
            </div>
          </form>
        )}

        {/* STEP 3: NEW PASSWORD */}
        {step === 'reset' && (
          <form onSubmit={handleResetPassword} className="fp-form">
            <label className="fp-label">New Password</label>
            <div className="fp-input-wrapper">
              <span className="fp-input-icon">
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
                type={showNewPass ? 'text' : 'password'}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Min 8 chars (A-Z, a-z, 0-9, @#$)"
                className="fp-input fp-input-pass"
                required
                disabled={loading}
              />
              <button
                type="button"
                className="fp-eye-btn"
                onClick={() => setShowNewPass(!showNewPass)}
              >
                {showNewPass ? 'Hide' : 'Show'}
              </button>
            </div>

            <label className="fp-label">Confirm Password</label>
            <div className="fp-input-wrapper">
              <span className="fp-input-icon">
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
                type={showConfirmPass ? 'text' : 'password'}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter your new password"
                className="fp-input fp-input-pass"
                required
                disabled={loading}
              />
              <button
                type="button"
                className="fp-eye-btn"
                onClick={() => setShowConfirmPass(!showConfirmPass)}
              >
                {showConfirmPass ? 'Hide' : 'Show'}
              </button>
            </div>

            <button type="submit" className="fp-submit-btn" disabled={loading}>
              <span>{loading ? 'Updating...' : 'Reset Password'}</span>
            </button>
          </form>
        )}

        <a
          href="/login"
          onClick={(e) => {
            e.preventDefault();
            navigate('/login');
          }}
          className="fp-back-link"
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.3"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <line x1="19" y1="12" x2="5" y2="12" />
            <polyline points="12 19 5 12 12 5" />
          </svg>
          <span>Back to Login</span>
        </a>
      </div>
    </div>
  );
}