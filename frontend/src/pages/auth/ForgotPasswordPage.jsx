import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import './ForgotPassword.css';

export default function ForgotPasswordPage() {
  const navigate = useNavigate();
  const [mobile, setMobile] = useState('');
  const [statusMsg, setStatusMsg] = useState({ type: '', text: '' });

  const handleSubmit = (e) => {
    e.preventDefault();
    setStatusMsg({ type: '', text: '' });

    const trimmedMobile = mobile.trim();
    if (!trimmedMobile) {
      setStatusMsg({ type: 'error', text: 'Per piacè inserite un numero di cellulare validu.' });
      return;
    }

    // Simulazione di mandamentu di l'OTP
    setStatusMsg({
      type: 'success',
      text: `OTP inviata cù successu à u numeru ${trimmedMobile}!`,
    });
  };

  return (
    <div className="fp-viewport">
      {/* Carta Centrale Bianca */}
      <div className="fp-card">
        {/* Intestatura Logò di a Marca */}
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

        <h5 className="fp-heading">Forgot Password?</h5>
        <p className="fp-desc">
          Enter your registered mobile number and we'll send you an OTP to reset your password.
        </p>

        {statusMsg.text && (
          <div className={`fp-alert ${statusMsg.type}`}>
            {statusMsg.text}
          </div>
        )}

        <form onSubmit={handleSubmit} className="fp-form">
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
              value={mobile}
              onChange={(e) => setMobile(e.target.value)}
              placeholder="Enter your registered mobile number"
              className="fp-input"
              required
            />
          </div>

          <button type="submit" className="fp-submit-btn">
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
            <span>Send OTP</span>
          </button>
        </form>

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