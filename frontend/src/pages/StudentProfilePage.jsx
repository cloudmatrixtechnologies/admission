// src/pages/StudentProfilePage.jsx
import React, { useState, useEffect, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import './StudentProfilePage.css';

const STORAGE_PROFILE_KEY = 'admizan_student_profile';
const APPS_STORAGE_KEY = 'admizan_student_applications';
const DEFAULT_COLLEGE_THUMB =
  'https://images.unsplash.com/photo-1562774053-701939374585?auto=format&fit=crop&w=400&q=80';

const DEFAULT_PROFILE_DATA = {
  personal: {
    avatarUrl: '',
    fullName: '',
    dateOfBirth: '',
    gender: 'Male',
    mobileNumber: '',
    email: '',
    community: '',
    district: '',
    state: 'Tamil Nadu',
  },
  educationHistory: [],
  academicResults: [],
  documents: [
    { id: 'doc_10th', label: '10th Marksheet', status: 'Not Uploaded', fileName: '', linkedEducationId: '' },
    { id: 'doc_12th', label: '12th Marksheet', status: 'Not Uploaded', fileName: '', linkedEducationId: '' },
    { id: 'doc_aadhaar', label: 'Aadhaar Card', status: 'Not Uploaded', fileName: '', linkedEducationId: '' },
    { id: 'doc_community', label: 'Community Certificate', status: 'Not Uploaded', fileName: '', linkedEducationId: '' },
  ],
  isSubmitted: false,
  submittedAt: null,
};

export function getSavedApplications() {
  try {
    const raw = localStorage.getItem(APPS_STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function createCollegeApplication(college, courseName = 'General Admission') {
  const existing = getSavedApplications();
  const collegeId = college?.collegeId || college?.id || college?._id || `col_${Date.now()}`;
  const formattedFee = college?.feeRange?.minFee
    ? `₹${Number(college.feeRange.minFee).toLocaleString()}${
        college?.feeRange?.maxFee ? ` - ₹${Number(college.feeRange.maxFee).toLocaleString()}` : ''
      }`
    : college?.annualFee || 'Contact College';

  const newApplication = {
    id: `app_${Date.now()}`,
    collegeId,
    collegeName: college?.collegeName || college?.name || 'College',
    courseName:
      courseName ||
      college?.courseName ||
      college?.preferredCourse ||
      'Undergraduate Program',
    city: college?.city || '',
    state: college?.state || '',
    annualFee: formattedFee,
    imageUrl: college?.thumbnailImage || college?.coverImage || college?.image || '',
    status: 'Under Review',
    statusNote: 'Application is being verified',
    notes: '',
    appliedDate: new Date().toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }),
  };

  const next = [newApplication, ...existing];
  try {
    localStorage.setItem(APPS_STORAGE_KEY, JSON.stringify(next));
    window.dispatchEvent(new Event('admizan-applications-updated'));
  } catch {
    // Ignore storage error
  }
  return newApplication;
}

export default function StudentProfilePage({ wishlistCount = 0 }) {
  const navigate = useNavigate();
  const auth = useAuth();
  const authUser = auth?.user;
  const contextLogout = auth?.handleLogout;
  const recordMeaningfulActivity = auth?.recordMeaningfulActivity;

  const [activeSidebarTab, setActiveSidebarTab] = useState('profile'); // 'profile' | 'applications'
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const [sessionInfo, setSessionInfo] = useState(() => {
    try {
      const raw = localStorage.getItem('admizan_student_session');
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });

  const [applications, setApplications] = useState(() => getSavedApplications());

  const [profile, setProfile] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_PROFILE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        return {
          ...DEFAULT_PROFILE_DATA,
          ...parsed,
          personal: { ...DEFAULT_PROFILE_DATA.personal, ...(parsed.personal || {}) },
          educationHistory: Array.isArray(parsed.educationHistory) ? parsed.educationHistory : [],
          academicResults: Array.isArray(parsed.academicResults) ? parsed.academicResults : [],
          documents: Array.isArray(parsed.documents) ? parsed.documents : DEFAULT_PROFILE_DATA.documents,
        };
      }
    } catch {
      // Ignore parse error
    }

    let initialSession = null;
    try {
      const raw = localStorage.getItem('admizan_student_session');
      initialSession = raw ? JSON.parse(raw) : null;
    } catch {
      initialSession = null;
    }

    return {
      ...DEFAULT_PROFILE_DATA,
      personal: {
        ...DEFAULT_PROFILE_DATA.personal,
        fullName: initialSession?.fullName || authUser?.fullName || 'Student Name',
        mobileNumber: initialSession?.mobileNumber
          ? `${initialSession.mobileCountry || '+91'} ${initialSession.mobileNumber}`
          : '',
        email: initialSession?.email || '',
        dateOfBirth: initialSession?.dateOfBirth || '',
        gender: initialSession?.gender
          ? initialSession.gender.charAt(0).toUpperCase() + initialSession.gender.slice(1)
          : 'Male',
      },
    };
  });

  const [activeEditSection, setActiveEditSection] = useState(null); // 'personal' | 'education' | 'results' | 'documents'
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState('');

  // View / Edit Application modal state
  const [viewingApp, setViewingApp] = useState(null);
  const [appEditForm, setAppEditForm] = useState({
    collegeName: '',
    courseName: '',
    status: 'Under Review',
    appliedDate: '',
    notes: '',
  });

  // Draft states for 4 profile sections
  const [draftPersonal, setDraftPersonal] = useState(profile.personal);
  const [eduForm, setEduForm] = useState({
    id: '',
    level: 'School (12th / HSC)',
    institution: '',
    boardOrUniversity: '',
    streamOrCourse: '',
    yearOfPassing: '',
  });
  const [resultForm, setResultForm] = useState({
    id: '',
    title: '',
    linkedEducationId: '',
    marksOrGrade: '',
    percentageOrCgpa: '',
    subjectNotes: '',
  });
  const [newDocLabel, setNewDocLabel] = useState('');

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    try {
      const raw = localStorage.getItem('admizan_student_session');
      if (raw) {
        const parsed = JSON.parse(raw);
        setSessionInfo(parsed);
        setProfile((prev) => ({
          ...prev,
          personal: {
            ...prev.personal,
            fullName: prev.personal.fullName || parsed.fullName || 'Student Name',
            mobileNumber:
              prev.personal.mobileNumber ||
              (parsed.mobileNumber
                ? `${parsed.mobileCountry || '+91'} ${parsed.mobileNumber}`
                : ''),
          },
        }));
      }
      setApplications(getSavedApplications());
    } catch {
      // Ignore storage error
    }

    const syncApps = () => {
      setApplications(getSavedApplications());
    };

    window.addEventListener('admizan-applications-updated', syncApps);
    window.addEventListener('storage', syncApps);
    return () => {
      window.removeEventListener('admizan-applications-updated', syncApps);
      window.removeEventListener('storage', syncApps);
    };
  }, []);

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 3200);
  };

  const saveProfileState = (nextProfile, successText = '') => {
    setProfile(nextProfile);
    try {
      localStorage.setItem(STORAGE_PROFILE_KEY, JSON.stringify(nextProfile));

      if (sessionInfo) {
        const updatedSession = {
          ...sessionInfo,
          fullName: nextProfile.personal.fullName || sessionInfo.fullName,
          avatarUrl: nextProfile.personal.avatarUrl ?? sessionInfo.avatarUrl ?? '',
        };
        localStorage.setItem('admizan_student_session', JSON.stringify(updatedSession));
        setSessionInfo(updatedSession);
        window.dispatchEvent(new Event('admizan-session-updated'));
      }
    } catch {
      // Ignore storage error
    }

    recordMeaningfulActivity?.();
    if (successText) showToast(successText);
  };

  const handleConfirmDeleteAccount = async () => {
    try {
      localStorage.removeItem(STORAGE_PROFILE_KEY);
      localStorage.removeItem('admizan_student_session');
      localStorage.removeItem(APPS_STORAGE_KEY);
      localStorage.removeItem('admizan_wishlist');
      localStorage.removeItem('user_role');
      localStorage.removeItem('auth_token');
      localStorage.removeItem('token');
      window.dispatchEvent(new Event('admizan-session-updated'));
      window.dispatchEvent(new Event('admizan-applications-updated'));
    } catch {
      // Ignore storage error
    }

    setShowDeleteConfirm(false);
    if (typeof contextLogout === 'function') {
      await contextLogout();
    }
    navigate('/');
  };

  // View / Edit Application handlers
  const handleOpenViewApplication = (app) => {
    setViewingApp(app);
    setAppEditForm({
      collegeName: app.collegeName || '',
      courseName: app.courseName || '',
      status: app.status || 'Under Review',
      appliedDate: app.appliedDate || app.appliedAt || '',
      notes: app.notes || app.statusNote || '',
    });
  };

  const handleSaveApplicationDetails = (e) => {
    e.preventDefault();
    if (!viewingApp) return;

    const nextApps = applications.map((item) =>
      item.id === viewingApp.id
        ? {
            ...item,
            collegeName: appEditForm.collegeName.trim() || item.collegeName,
            courseName: appEditForm.courseName.trim() || item.courseName,
            status: appEditForm.status || 'Under Review',
            appliedDate: appEditForm.appliedDate || item.appliedDate,
            notes: appEditForm.notes,
            statusNote: appEditForm.notes.trim() || item.statusNote,
          }
        : item
    );

    setApplications(nextApps);
    try {
      localStorage.setItem(APPS_STORAGE_KEY, JSON.stringify(nextApps));
      window.dispatchEvent(new Event('admizan-applications-updated'));
    } catch {
      // Ignore storage error
    }

    recordMeaningfulActivity?.();
    setViewingApp(null);
    showToast('Application details updated.');
  };


  const handleDeleteApplication = (appId) => {
    const nextApps = applications.filter((item) => item.id !== appId);
    setApplications(nextApps);
    try {
      localStorage.setItem(APPS_STORAGE_KEY, JSON.stringify(nextApps));
      window.dispatchEvent(new Event('admizan-applications-updated'));
    } catch {
      // Ignore storage error
    }
    if (viewingApp?.id === appId) {
      setViewingApp(null);
    }
    showToast('Application removed.');
  };


  // Completion checks for the 4 core sections
  const isPersonalComplete = useMemo(() => {
    const p = profile.personal;
    return Boolean(
      p.fullName?.trim() &&
        p.dateOfBirth?.trim() &&
        p.gender?.trim() &&
        p.mobileNumber?.trim() &&
        p.email?.trim()
    );
  }, [profile.personal]);

  const isEducationComplete = profile.educationHistory.length > 0;
  const isResultsComplete = profile.academicResults.length > 0;

  const uploadedDocsCount = useMemo(
    () => profile.documents.filter((d) => d.status === 'Uploaded').length,
    [profile.documents]
  );
  const isDocumentsComplete = uploadedDocsCount > 0;

  const completionPercent = useMemo(() => {
    let score = 0;
    if (isPersonalComplete) score += 25;
    if (isEducationComplete) score += 25;
    if (isResultsComplete) score += 25;
    if (isDocumentsComplete) score += 25;
    return Math.min(100, score);
  }, [isPersonalComplete, isEducationComplete, isResultsComplete, isDocumentsComplete]);

  const studentDisplayName =
    profile.personal.fullName || sessionInfo?.fullName || authUser?.fullName || 'Student';

  const handleOpenEdit = (section) => {
    setDraftPersonal(profile.personal);
    setActiveEditSection(section);
  };

  const handleCompleteProfileJump = () => {
    if (!isPersonalComplete) return handleOpenEdit('personal');
    if (!isEducationComplete) return handleOpenEdit('education');
    if (!isResultsComplete) return handleOpenEdit('results');
    if (!isDocumentsComplete) return handleOpenEdit('documents');
    handleReviewAndSubmit();
  };

  // 1. Personal Profile Handler
  const handleSavePersonal = (e) => {
    e.preventDefault();
    saveProfileState(
      { ...profile, personal: draftPersonal, isSubmitted: false },
      'Personal profile updated.'
    );
    setActiveEditSection(null);
  };

  // 2. Education History Handlers
  const handleAddOrUpdateEducation = (e) => {
    e.preventDefault();
    if (!eduForm.institution.trim() || !eduForm.yearOfPassing.trim()) return;

    const entry = {
      ...eduForm,
      id: eduForm.id || `edu_${Date.now()}`,
    };

    const exists = profile.educationHistory.some((item) => item.id === entry.id);
    const nextList = exists
      ? profile.educationHistory.map((item) => (item.id === entry.id ? entry : item))
      : [...profile.educationHistory, entry];

    saveProfileState(
      { ...profile, educationHistory: nextList, isSubmitted: false },
      exists ? 'Education record updated.' : 'Education record added.'
    );

    setEduForm({
      id: '',
      level: 'School (12th / HSC)',
      institution: '',
      boardOrUniversity: '',
      streamOrCourse: '',
      yearOfPassing: '',
    });
  };

  const handleDeleteEducation = (eduId) => {
    const nextList = profile.educationHistory.filter((item) => item.id !== eduId);
    saveProfileState(
      { ...profile, educationHistory: nextList, isSubmitted: false },
      'Education record removed.'
    );
  };

  // 3. Academic Results Handlers
  const handleAddOrUpdateResult = (e) => {
    e.preventDefault();
    if (!resultForm.title.trim() || !resultForm.percentageOrCgpa.trim()) return;

    const entry = {
      ...resultForm,
      id: resultForm.id || `res_${Date.now()}`,
    };

    const exists = profile.academicResults.some((item) => item.id === entry.id);
    const nextList = exists
      ? profile.academicResults.map((item) => (item.id === entry.id ? entry : item))
      : [...profile.academicResults, entry];

    saveProfileState(
      { ...profile, academicResults: nextList, isSubmitted: false },
      exists ? 'Academic result updated.' : 'Academic result added.'
    );

    setResultForm({
      id: '',
      title: '',
      linkedEducationId: '',
      marksOrGrade: '',
      percentageOrCgpa: '',
      subjectNotes: '',
    });
  };

  const handleDeleteResult = (resId) => {
    const nextList = profile.academicResults.filter((item) => item.id !== resId);
    saveProfileState(
      { ...profile, academicResults: nextList, isSubmitted: false },
      'Academic result removed.'
    );
  };

  // 4. Documents Handlers
  const handleDocumentFileChange = (docId, e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const nextDocs = profile.documents.map((doc) =>
      doc.id === docId ? { ...doc, status: 'Uploaded', fileName: file.name } : doc
    );
    saveProfileState({ ...profile, documents: nextDocs, isSubmitted: false }, 'Document uploaded.');
  };

  const handleDocumentLinkChange = (docId, linkedEducationId) => {
    const nextDocs = profile.documents.map((doc) =>
      doc.id === docId ? { ...doc, linkedEducationId } : doc
    );
    saveProfileState({ ...profile, documents: nextDocs, isSubmitted: false });
  };

  const handleRemoveDocument = (docId) => {
    const nextDocs = profile.documents.map((doc) =>
      doc.id === docId ? { ...doc, status: 'Not Uploaded', fileName: '' } : doc
    );
    saveProfileState({ ...profile, documents: nextDocs, isSubmitted: false }, 'Document removed.');
  };

  const handleAddCustomDocument = (e) => {
    e.preventDefault();
    if (!newDocLabel.trim()) return;
    const newDoc = {
      id: `doc_${Date.now()}`,
      label: newDocLabel.trim(),
      status: 'Not Uploaded',
      fileName: '',
      linkedEducationId: '',
    };
    saveProfileState(
      { ...profile, documents: [...profile.documents, newDoc], isSubmitted: false },
      'Document slot added.'
    );
    setNewDocLabel('');
  };

  const handleReviewAndSubmit = () => {
    if (!isPersonalComplete || !isEducationComplete || !isResultsComplete || !isDocumentsComplete) {
      showToast('Please complete Personal Profile, Education History, Academic Results, and Documents.');
      return;
    }
    saveProfileState(
      {
        ...profile,
        isSubmitted: true,
        submittedAt: new Date().toLocaleDateString('en-IN', {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
        }),
      },
      'Profile verified and submitted! You are ready to apply to colleges.'
    );
  };

  const getEducationLabelById = (eduId) => {
    if (!eduId) return '';
    const found = profile.educationHistory.find((e) => e.id === eduId);
    return found ? `${found.level} — ${found.institution}` : '';
  };

  const formatDisplayDate = (rawDate) => {
    if (!rawDate) return 'Not Provided';
    const d = new Date(rawDate);
    if (Number.isNaN(d.getTime())) return rawDate;
    return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'long', year: 'numeric' });
  };

  const handleAvatarUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      return showToast('Please select a valid image file (JPG, PNG, or WEBP).');
    }
    if (file.size > 5 * 1024 * 1024) {
      return showToast('Profile photo must be smaller than 5 MB.');
    }

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!dataUrl) return;
      saveProfileState(
        { ...profile, personal: { ...profile.personal, avatarUrl: dataUrl } },
        'Profile photo updated.'
      );
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveAvatar = () => {
    saveProfileState(
      { ...profile, personal: { ...profile.personal, avatarUrl: '' } },
      'Profile photo removed.'
    );
  };

  return (
    <div className="sp-page-shell">
      <div className="sp-layout-grid">
        {/* ==================== LEFT SIDEBAR ==================== */}
        <aside className="sp-sidebar">
          <div className="sp-sidebar-profile-card">
            <label className="sp-avatar-upload-label" title="Click to upload profile photo">
              {profile.personal.avatarUrl ? (
                <img
                  src={profile.personal.avatarUrl}
                  alt={studentDisplayName}
                  className="sp-avatar-img"
                />
              ) : (
                <div className="sp-avatar-circle" aria-hidden="true">
                  {studentDisplayName.charAt(0).toUpperCase()}
                </div>
              )}
              <span className="sp-avatar-camera-badge" aria-hidden="true">
                <svg
                  width="13"
                  height="13"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
                  <circle cx="12" cy="13" r="4" />
                </svg>
              </span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                hidden
                onChange={handleAvatarUpload}
              />
            </label>

            <h2 className="sp-sidebar-name">{studentDisplayName}</h2>

            {profile.personal.avatarUrl && (
              <button type="button" className="sp-remove-photo-btn" onClick={handleRemoveAvatar}>
                Remove photo
              </button>
            )}
          </div>

          <nav className="sp-sidebar-nav" aria-label="Student Account Navigation">
            <button
              type="button"
              className={`sp-nav-item ${activeSidebarTab === 'profile' ? 'active' : ''}`}
              onClick={() => {
                setActiveSidebarTab('profile');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            >
              <svg className="sp-nav-svg" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                <circle cx="12" cy="7" r="4" />
              </svg>
              <span>My Profile</span>
            </button>

            <button
              type="button"
              className={`sp-nav-item sp-nav-item-between ${activeSidebarTab === 'applications' ? 'active' : ''}`}
              onClick={() => {
                setActiveSidebarTab('applications');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            >
              <span className="sp-nav-left">
                <svg className="sp-nav-svg" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                  <polyline points="14 2 14 8 20 8" />
                  <line x1="16" y1="13" x2="8" y2="13" />
                  <line x1="16" y1="17" x2="8" y2="17" />
                </svg>
                <span>My Applications</span>
              </span>
              {applications.length > 0 && <span className="sp-nav-badge">{applications.length}</span>}
            </button>

            <Link to="/wishlist" className="sp-nav-item sp-nav-item-between">
              <span className="sp-nav-left">
                <svg className="sp-nav-svg" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
                </svg>
                <span>Wishlist</span>
              </span>
              {wishlistCount > 0 && <span className="sp-nav-badge">{wishlistCount}</span>}
            </Link>
          </nav>

          <div className="sp-help-box">
            <div className="sp-help-header">
              <span className="sp-help-icon" aria-hidden="true">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M3 18v-6a9 9 0 0 1 18 0v6" />
                  <path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3zM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z" />
                </svg>
              </span>
              <div>
                <div className="sp-help-title">Need Help?</div>
                <div className="sp-help-sub">Get support for your admission journey.</div>
              </div>
            </div>
            <Link to="/contact" className="sp-help-btn">
              Contact Support
            </Link>
          </div>

          <button
            type="button"
            className="sp-delete-account-btn"
            onClick={() => setShowDeleteConfirm(true)}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <polyline points="3 6 5 6 21 6" />
              <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
              <line x1="10" y1="11" x2="10" y2="17" />
              <line x1="14" y1="11" x2="14" y2="17" />
            </svg>
            <span>Delete Account</span>
          </button>
        </aside>

        {/* ==================== RIGHT MAIN WORKSPACE ==================== */}
        <main className="sp-main-area">
          {toastMessage && <div className="sp-toast-banner">{toastMessage}</div>}

          {activeSidebarTab === 'applications' ? (
            /* ==================== MY APPLICATIONS VIEW ==================== */
            <section className="sp-detail-card sp-applications-panel">
              <div className="sp-section-header-row">
                <div>
                  <h1 className="sp-page-title">My Applications</h1>
                  <p className="sp-page-subtitle">
                    Track and manage all your college applications in one place.
                  </p>
                </div>
              </div>

              <div className="sp-app-toolbar">
                <div className="sp-app-filter-tabs">
                  <span className="sp-app-filter-btn active">
                    All Applications ({applications.length})
                  </span>
                </div>
              </div>

              {applications.length === 0 ? (
                <div className="sp-apps-empty">
                  <div className="sp-apps-empty-icon">📋</div>
                  <h3>No Applications Submitted Yet</h3>
                  <p>
                    Click <strong>Apply Now</strong> on any college card to submit an application
                    and track it here.
                  </p>
                  <Link
                    to="/colleges"
                    className="btn-sp-edit-primary"
                    style={{ textDecoration: 'none' }}
                  >
                    Browse Colleges →
                  </Link>
                </div>
              ) : (
                <div className="sp-apps-list">
                  {applications.map((app, index) => {
                    const status = app.status || 'Under Review';
                    const defaultNote =
                      status === 'Approved'
                        ? 'Admission Confirmed'
                        : status === 'Rejected'
                        ? 'Does not meet the eligibility criteria'
                        : 'Application is being verified';

                    return (
                      <div key={app.id || index} className="sp-app-item-row">
                        <img
                          src={app.imageUrl || DEFAULT_COLLEGE_THUMB}
                          alt={app.collegeName}
                          className="sp-app-thumb"
                          onError={(e) => {
                            e.currentTarget.onerror = null;
                            e.currentTarget.src = DEFAULT_COLLEGE_THUMB;
                          }}
                        />

                        <div className="sp-app-item-main">
                          <h3 className="sp-app-college">{app.collegeName}</h3>
                          <div className="sp-app-course-line">🎓 {app.courseName}</div>
                          <div className="sp-app-date-line">
                            📅 Applied on {app.appliedDate || app.appliedAt || 'Recently'}
                          </div>
                        </div>

                        <div className="sp-app-item-status">
                          <div className="sp-app-status-note">
                            {app.statusNote || defaultNote}
                          </div>
                        </div>

                       <div className="sp-app-item-actions">
                          <button
                            type="button"
                            className="sp-app-view-btn"
                            onClick={() => handleOpenViewApplication(app)}
                          >
                            👁️ View Application
                          </button>
                          <button
                            type="button"
                            className="btn-sp-remove-doc"
                            onClick={() => handleDeleteApplication(app.id)}
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          ) : (
            /* ==================== MY PROFILE VIEW (4 SECTIONS) ==================== */
            <>
              {/* Profile Completion Card + 4-Step Tracker */}
              <section className="sp-completion-card">
                <div className="sp-completion-top">
                  <div className="sp-ring-and-copy">
                    <div
                      className="sp-progress-ring"
                      style={{
                        background: `conic-gradient(#10b981 ${completionPercent * 3.6}deg, #e2e8f0 0deg)`,
                      }}
                    >
                      <div className="sp-progress-ring-inner">{completionPercent}%</div>
                    </div>

                    <div>
                      <h2 className="sp-completion-title">Profile Completion</h2>
                      <p className="sp-completion-desc">
                        Complete your personal profile, education history, academic results, and
                        documents to apply for colleges.
                      </p>
                    </div>
                  </div>

                  {completionPercent < 100 ? (
                    <div className="sp-incomplete-alert-box">
                      <div className="sp-alert-left">
                        <span className="sp-alert-dot">!</span>
                        <div>
                          <div className="sp-alert-heading">Your profile is not complete</div>
                          <div className="sp-alert-text">
                            Please complete the missing details to apply for colleges.
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        className="btn-sp-complete-now"
                        onClick={handleCompleteProfileJump}
                      >
                        Complete Profile →
                      </button>
                    </div>
                  ) : (
                    <div className="sp-complete-alert-box">
                      <span className="sp-complete-check">✓</span>
                      <div>
                        <div className="sp-complete-heading">Profile 100% Complete</div>
                        <div className="sp-complete-text">
                          All 4 sections verified and ready for college applications.
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                <div className="sp-stepper-row">
                  <button type="button" className="sp-step-pill" onClick={() => handleOpenEdit('personal')}>
                    <span className={`sp-step-circle ${isPersonalComplete ? 'done' : 'warn'}`}>
                      {isPersonalComplete ? '✓' : '1'}
                    </span>
                    <div className="sp-step-meta">
                      <span className="sp-step-label">Personal Profile</span>
                      <span className={`sp-step-tag ${isPersonalComplete ? 'tag-green' : 'tag-red'}`}>
                        {isPersonalComplete ? 'Completed' : 'Incomplete'}
                      </span>
                    </div>
                  </button>

                  <span className="sp-step-arrow">›</span>

                  <button type="button" className="sp-step-pill" onClick={() => handleOpenEdit('education')}>
                    <span className={`sp-step-circle ${isEducationComplete ? 'done' : 'warn'}`}>
                      {isEducationComplete ? '✓' : '2'}
                    </span>
                    <div className="sp-step-meta">
                      <span className="sp-step-label">Education History</span>
                      <span className={`sp-step-tag ${isEducationComplete ? 'tag-green' : 'tag-red'}`}>
                        {isEducationComplete ? 'Completed' : 'Incomplete'}
                      </span>
                    </div>
                  </button>

                  <span className="sp-step-arrow">›</span>

                  <button type="button" className="sp-step-pill" onClick={() => handleOpenEdit('results')}>
                    <span className={`sp-step-circle ${isResultsComplete ? 'done' : 'warn'}`}>
                      {isResultsComplete ? '✓' : '3'}
                    </span>
                    <div className="sp-step-meta">
                      <span className="sp-step-label">Academic Results</span>
                      <span className={`sp-step-tag ${isResultsComplete ? 'tag-green' : 'tag-red'}`}>
                        {isResultsComplete ? 'Completed' : 'Incomplete'}
                      </span>
                    </div>
                  </button>

                  <span className="sp-step-arrow">›</span>

                  <button type="button" className="sp-step-pill" onClick={() => handleOpenEdit('documents')}>
                    <span className={`sp-step-circle ${isDocumentsComplete ? 'done' : 'danger'}`}>
                      {isDocumentsComplete ? '✓' : '4'}
                    </span>
                    <div className="sp-step-meta">
                      <span className="sp-step-label">Documents</span>
                      <span className={`sp-step-tag ${isDocumentsComplete ? 'tag-green' : 'tag-red'}`}>
                        {isDocumentsComplete ? 'Completed' : 'Incomplete'}
                      </span>
                    </div>
                  </button>
                </div>
              </section>

              {/* My Profile Header Row */}
              <div className="sp-section-header-row">
                <div>
                  <h1 className="sp-page-title">My Profile</h1>
                  <p className="sp-page-subtitle">
                    Manage your personal profile, education history, academic results, and documents.
                  </p>
                </div>

                <div className="sp-header-actions">
                  <button type="button" className="btn-sp-preview" onClick={() => setIsPreviewOpen(true)}>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                      <circle cx="12" cy="12" r="3" />
                    </svg>
                    <span>Preview Profile</span>
                  </button>

                  <button type="button" className="btn-sp-edit-primary" onClick={() => handleOpenEdit('personal')}>
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                      <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                    </svg>
                    <span>Edit Profile</span>
                  </button>
                </div>
              </div>

              {/* 1. SECTION CARD: PERSONAL PROFILE */}
              <section className="sp-detail-card">
                <div
                  className="sp-detail-card-head"
                  onClick={() => handleOpenEdit('personal')}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => e.key === 'Enter' && handleOpenEdit('personal')}
                >
                  <div className="sp-card-title-group">
                    <div className="sp-card-icon-box" aria-hidden="true">
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                        <circle cx="12" cy="7" r="4" />
                      </svg>
                    </div>
                    <div>
                      <h3 className="sp-card-title">1. Personal Profile</h3>
                      <p className="sp-card-sub">Name, date of birth, gender and contact details.</p>
                    </div>
                  </div>

                  <div className="sp-card-status-right">
                    <span className={`sp-status-pill ${isPersonalComplete ? 'pill-green' : 'pill-red'}`}>
                      {isPersonalComplete ? '✓ Completed' : '! Incomplete'}
                    </span>
                    <span className="sp-chevron">›</span>
                  </div>
                </div>

                <div className="sp-fields-grid-5">
                  <div className="sp-field-item">
                    <span className="sp-field-label">Full Name</span>
                    <span className="sp-field-value">{profile.personal.fullName || 'Not Provided'}</span>
                  </div>
                  <div className="sp-field-item">
                    <span className="sp-field-label">Date of Birth</span>
                    <span className="sp-field-value">{formatDisplayDate(profile.personal.dateOfBirth)}</span>
                  </div>
                  <div className="sp-field-item">
                    <span className="sp-field-label">Gender</span>
                    <span className="sp-field-value">{profile.personal.gender || 'Not Provided'}</span>
                  </div>
                  <div className="sp-field-item">
                    <span className="sp-field-label">Mobile Number</span>
                    <span className="sp-field-value">{profile.personal.mobileNumber || 'Not Provided'}</span>
                  </div>
                  <div className="sp-field-item">
                    <span className="sp-field-label">Email ID</span>
                    <span className="sp-field-value">{profile.personal.email || 'Not Provided'}</span>
                  </div>
                </div>
              </section>

              {/* 2. SECTION CARD: EDUCATION HISTORY */}
              <section className="sp-detail-card">
                <div
                  className="sp-detail-card-head"
                  onClick={() => handleOpenEdit('education')}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => e.key === 'Enter' && handleOpenEdit('education')}
                >
                  <div className="sp-card-title-group">
                    <div className="sp-card-icon-box" aria-hidden="true">
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
                        <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
                      </svg>
                    </div>
                    <div>
                      <h3 className="sp-card-title">2. Education History</h3>
                      <p className="sp-card-sub">Multiple school, Diploma, ITI, UG and PG records.</p>
                    </div>
                  </div>

                  <div className="sp-card-status-right">
                    <span className={`sp-status-pill ${isEducationComplete ? 'pill-green' : 'pill-red'}`}>
                      {isEducationComplete ? `✓ ${profile.educationHistory.length} Added` : '! Incomplete'}
                    </span>
                    <span className="sp-chevron">›</span>
                  </div>
                </div>

                {profile.educationHistory.length > 0 && (
                  <div className="sp-records-list">
                    {profile.educationHistory.map((edu) => (
                      <div key={edu.id} className="sp-record-card-row" onClick={() => handleOpenEdit('education')}>
                        <div>
                          <div className="sp-record-title">
                            {edu.level} — {edu.institution}
                          </div>
                          <div className="sp-record-sub">
                            {edu.boardOrUniversity || 'Board/University'} • {edu.streamOrCourse || 'General'} • Passed {edu.yearOfPassing}
                          </div>
                        </div>
                        <span className="sp-record-tag">{edu.yearOfPassing}</span>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              {/* 3. SECTION CARD: ACADEMIC RESULTS */}
              <section className="sp-detail-card">
                <div
                  className="sp-detail-card-head"
                  onClick={() => handleOpenEdit('results')}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => e.key === 'Enter' && handleOpenEdit('results')}
                >
                  <div className="sp-card-title-group">
                    <div className="sp-card-icon-box" aria-hidden="true">
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <line x1="18" y1="20" x2="18" y2="10" />
                        <line x1="12" y1="20" x2="12" y2="4" />
                        <line x1="6" y1="20" x2="6" y2="14" />
                      </svg>
                    </div>
                    <div>
                      <h3 className="sp-card-title">3. Academic Results</h3>
                      <p className="sp-card-sub">Marksheets, subject marks, semester results and grades.</p>
                    </div>
                  </div>

                  <div className="sp-card-status-right">
                    <span className={`sp-status-pill ${isResultsComplete ? 'pill-green' : 'pill-red'}`}>
                      {isResultsComplete ? `✓ ${profile.academicResults.length} Added` : '! Incomplete'}
                    </span>
                    <span className="sp-chevron">›</span>
                  </div>
                </div>

                {profile.academicResults.length > 0 && (
                  <div className="sp-records-list">
                    {profile.academicResults.map((res) => (
                      <div key={res.id} className="sp-record-card-row" onClick={() => handleOpenEdit('results')}>
                        <div>
                          <div className="sp-record-title">{res.title}</div>
                          <div className="sp-record-sub">
                            {res.marksOrGrade ? `Marks/Grade: ${res.marksOrGrade}` : ''}
                            {res.linkedEducationId ? ` • Linked: ${getEducationLabelById(res.linkedEducationId)}` : ''}
                            {res.subjectNotes ? ` • ${res.subjectNotes}` : ''}
                          </div>
                        </div>
                        <span className="sp-record-tag tag-blue">{res.percentageOrCgpa}</span>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              {/* 4. SECTION CARD: DOCUMENTS */}
              <section className="sp-detail-card">
                <div
                  className="sp-detail-card-head"
                  onClick={() => handleOpenEdit('documents')}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => e.key === 'Enter' && handleOpenEdit('documents')}
                >
                  <div className="sp-card-title-group">
                    <div className="sp-card-icon-box" aria-hidden="true">
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M14 2H6a2.5 2.5 0 0 0-2.5 2.5v15A2.5 2.5 0 0 0 6 22h12a2.5 2.5 0 0 0 2.5-2.5V8.5L14 2zm0 2.1L18.4 8.5H15a1 1 0 0 1-1-1V4.1zM8 11.5h8a1 1 0 0 1 0 2H8a1 1 0 0 1 0-2zm0 3.75h8a1 1 0 0 1 0 2H8a1 1 0 0 1 0-2zm0 3.75h4.5a1 1 0 0 1 0 2H8a1 1 0 0 1 0-2z" />
                      </svg>
                    </div>
                    <div>
                      <h3 className="sp-card-title">4. Documents</h3>
                      <p className="sp-card-sub">
                        Upload original certificates and marksheets. Link each document to the relevant education record.
                      </p>
                    </div>
                  </div>

                  <div className="sp-card-status-right">
                    <span className={`sp-status-pill ${isDocumentsComplete ? 'pill-green' : 'pill-red'}`}>
                      {isDocumentsComplete ? `✓ ${uploadedDocsCount} Uploaded` : '! Incomplete'}
                    </span>
                    <span className="sp-chevron">›</span>
                  </div>
                </div>

                <div className="sp-docs-grid-4">
                  {profile.documents.map((doc) => {
                    const isUploaded = doc.status === 'Uploaded';
                    const linkedLabel = getEducationLabelById(doc.linkedEducationId);
                    return (
                      <div key={doc.id} className="sp-doc-item" onClick={() => handleOpenEdit('documents')}>
                        <div className={`sp-doc-icon ${isUploaded ? 'doc-green' : 'doc-red'}`} aria-hidden="true">
                          <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                            <path d="M14 2H6a2.5 2.5 0 0 0-2.5 2.5v15A2.5 2.5 0 0 0 6 22h12a2.5 2.5 0 0 0 2.5-2.5V8.5L14 2zm0 2.1L18.4 8.5H15a1 1 0 0 1-1-1V4.1zM8 11.5h8a1 1 0 0 1 0 2H8a1 1 0 0 1 0-2zm0 3.75h8a1 1 0 0 1 0 2H8a1 1 0 0 1 0-2zm0 3.75h4.5a1 1 0 0 1 0 2H8a1 1 0 0 1 0-2z" />
                          </svg>
                        </div>
                        <div className="sp-doc-info">
                          <div className="sp-doc-name">{doc.label}</div>
                          <span className={`sp-doc-badge ${isUploaded ? 'badge-up' : 'badge-miss'}`}>
                            {doc.status}
                          </span>
                          {linkedLabel && <div className="sp-doc-linked-tag">Linked: {linkedLabel}</div>}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* Review & Submit Card */}
              <section className="sp-detail-card">
                <div
                  className="sp-detail-card-head"
                  onClick={handleReviewAndSubmit}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => e.key === 'Enter' && handleReviewAndSubmit()}
                >
                  <div className="sp-card-title-group">
                    <div className="sp-card-icon-box" aria-hidden="true">
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                        <polyline points="22 4 12 14.01 9 11.01" />
                      </svg>
                    </div>
                    <div>
                      <h3 className="sp-card-title">Review & Submit</h3>
                      <p className="sp-card-sub">
                        {profile.isSubmitted
                          ? `Verified and submitted on ${profile.submittedAt}.`
                          : 'Verify all 4 sections before applying.'}
                      </p>
                    </div>
                  </div>

                  <div className="sp-card-status-right">
                    <span className={`sp-status-pill ${profile.isSubmitted ? 'pill-green' : 'pill-gray'}`}>
                      {profile.isSubmitted ? '✓ Submitted' : '! Not Started'}
                    </span>
                    <span className="sp-chevron">›</span>
                  </div>
                </div>
              </section>
            </>
          )}
        </main>
      </div>

      {/* ==================== VIEW / EDIT APPLICATION MODAL ==================== */}
      {viewingApp && (
        <div
          className="sp-modal-overlay"
          onClick={() => setViewingApp(null)}
          role="dialog"
          aria-modal="true"
        >
          <div className="sp-modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="sp-modal-header">
              <h3 className="sp-preview-title">Application Details</h3>
              <button
                type="button"
                className="sp-modal-close"
                onClick={() => setViewingApp(null)}
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveApplicationDetails} className="sp-modal-form">
              <div className="sp-preview-block" style={{ marginBottom: '14px' }}>
                <p>
                  <strong>Location:</strong>{' '}
                  {[viewingApp.city, viewingApp.state].filter(Boolean).join(', ') || 'Not Specified'} |{' '}
                  <strong>Annual Fee:</strong> {viewingApp.annualFee || 'Contact College'}
                </p>
                <p>
                  <strong>Applicant:</strong> {studentDisplayName}
                </p>
              </div>

              <div className="sp-form-grid-2">
                <div>
                  <label className="sp-input-label">College Name</label>
                  <input
                    type="text"
                    className="sp-input"
                    value={appEditForm.collegeName}
                    onChange={(e) => setAppEditForm({ ...appEditForm, collegeName: e.target.value })}
                  />
                </div>
                <div>
                  <label className="sp-input-label">Course / Program</label>
                  <input
                    type="text"
                    className="sp-input"
                    value={appEditForm.courseName}
                    onChange={(e) => setAppEditForm({ ...appEditForm, courseName: e.target.value })}
                  />
                </div>
                <div>
                  <label className="sp-input-label">Status</label>
                  <select
                    className="sp-input"
                    value={appEditForm.status}
                    onChange={(e) => setAppEditForm({ ...appEditForm, status: e.target.value })}
                  >
                    <option value="Under Review">Under Review</option>
                    <option value="Approved">Approved</option>
                    <option value="Rejected">Rejected</option>
                  </select>
                </div>
                <div>
                  <label className="sp-input-label">Applied Date</label>
                  <input
                    type="text"
                    className="sp-input"
                    value={appEditForm.appliedDate}
                    onChange={(e) => setAppEditForm({ ...appEditForm, appliedDate: e.target.value })}
                  />
                </div>
                <div style={{ gridColumn: '1 / -1' }}>
                  <label className="sp-input-label">Application Notes / Remarks</label>
                  <input
                    type="text"
                    className="sp-input"
                    placeholder="Add preferred branch, quota, or notes"
                    value={appEditForm.notes}
                    onChange={(e) => setAppEditForm({ ...appEditForm, notes: e.target.value })}
                  />
                </div>
              </div>

              <div className="sp-modal-footer">
                <button type="button" className="btn-sp-cancel" onClick={() => setViewingApp(null)}>
                  Close
                </button>
                <button type="submit" className="btn-sp-save">
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================== EDIT DRAWER / MODAL (4 SECTIONS) ==================== */}
      {activeEditSection && (
        <div
          className="sp-modal-overlay"
          onClick={() => setActiveEditSection(null)}
          role="dialog"
          aria-modal="true"
        >
          <div className="sp-modal-box sp-modal-box-wide" onClick={(e) => e.stopPropagation()}>
            <div className="sp-modal-header">
              <div className="sp-modal-tabs">
                <button
                  type="button"
                  className={`sp-modal-tab ${activeEditSection === 'personal' ? 'active' : ''}`}
                  onClick={() => setActiveEditSection('personal')}
                >
                  1. Personal Profile
                </button>
                <button
                  type="button"
                  className={`sp-modal-tab ${activeEditSection === 'education' ? 'active' : ''}`}
                  onClick={() => setActiveEditSection('education')}
                >
                  2. Education History ({profile.educationHistory.length})
                </button>
                <button
                  type="button"
                  className={`sp-modal-tab ${activeEditSection === 'results' ? 'active' : ''}`}
                  onClick={() => setActiveEditSection('results')}
                >
                  3. Academic Results ({profile.academicResults.length})
                </button>
                <button
                  type="button"
                  className={`sp-modal-tab ${activeEditSection === 'documents' ? 'active' : ''}`}
                  onClick={() => setActiveEditSection('documents')}
                >
                  4. Documents ({uploadedDocsCount}/{profile.documents.length})
                </button>
              </div>

              <button
                type="button"
                className="sp-modal-close"
                onClick={() => setActiveEditSection(null)}
              >
                ✕
              </button>
            </div>

            {activeEditSection === 'personal' && (
              <form onSubmit={handleSavePersonal} className="sp-modal-form">
                <div className="sp-form-grid-2">
                  <div>
                    <label className="sp-input-label">Full Name *</label>
                    <input
                      type="text"
                      required
                      className="sp-input"
                      value={draftPersonal.fullName}
                      onChange={(e) => setDraftPersonal({ ...draftPersonal, fullName: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="sp-input-label">Date of Birth *</label>
                    <input
                      type="date"
                      required
                      className="sp-input"
                      value={draftPersonal.dateOfBirth}
                      onChange={(e) => setDraftPersonal({ ...draftPersonal, dateOfBirth: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="sp-input-label">Gender *</label>
                    <select
                      className="sp-input"
                      value={draftPersonal.gender}
                      onChange={(e) => setDraftPersonal({ ...draftPersonal, gender: e.target.value })}
                    >
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                  <div>
                    <label className="sp-input-label">Mobile Number *</label>
                    <input
                      type="text"
                      required
                      className="sp-input"
                      placeholder="+91 98765 43210"
                      value={draftPersonal.mobileNumber}
                      onChange={(e) => setDraftPersonal({ ...draftPersonal, mobileNumber: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="sp-input-label">Email ID *</label>
                    <input
                      type="email"
                      required
                      className="sp-input"
                      placeholder="student@example.com"
                      value={draftPersonal.email}
                      onChange={(e) => setDraftPersonal({ ...draftPersonal, email: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="sp-input-label">Community</label>
                    <select
                      className="sp-input"
                      value={draftPersonal.community}
                      onChange={(e) => setDraftPersonal({ ...draftPersonal, community: e.target.value })}
                    >
                      <option value="">Select</option>
                      <option value="OC">OC</option>
                      <option value="BC">BC</option>
                      <option value="MBC">MBC</option>
                      <option value="SC">SC</option>
                      <option value="ST">ST</option>
                    </select>
                  </div>
                  <div>
                    <label className="sp-input-label">District / City</label>
                    <input
                      type="text"
                      className="sp-input"
                      placeholder="e.g. Salem"
                      value={draftPersonal.district}
                      onChange={(e) => setDraftPersonal({ ...draftPersonal, district: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="sp-input-label">State</label>
                    <input
                      type="text"
                      className="sp-input"
                      value={draftPersonal.state}
                      onChange={(e) => setDraftPersonal({ ...draftPersonal, state: e.target.value })}
                    />
                  </div>
                </div>

                <div className="sp-modal-footer">
                  <button type="button" className="btn-sp-cancel" onClick={() => setActiveEditSection(null)}>
                    Cancel
                  </button>
                  <button type="submit" className="btn-sp-save">
                    Save Personal Profile
                  </button>
                </div>
              </form>
            )}

            {activeEditSection === 'education' && (
              <div className="sp-modal-form">
                <form onSubmit={handleAddOrUpdateEducation} className="sp-sub-form-box">
                  <div className="sp-form-grid-2">
                    <div>
                      <label className="sp-input-label">Education Level *</label>
                      <select
                        className="sp-input"
                        value={eduForm.level}
                        onChange={(e) => setEduForm({ ...eduForm, level: e.target.value })}
                      >
                        <option value="School (10th / SSLC)">School (10th / SSLC)</option>
                        <option value="School (12th / HSC)">School (12th / HSC)</option>
                        <option value="Diploma">Diploma</option>
                        <option value="ITI">ITI</option>
                        <option value="Undergraduate (UG)">Undergraduate (UG)</option>
                        <option value="Postgraduate (PG)">Postgraduate (PG)</option>
                      </select>
                    </div>
                    <div>
                      <label className="sp-input-label">School / College Name *</label>
                      <input
                        type="text"
                        required
                        className="sp-input"
                        placeholder="e.g. Govt Higher Secondary School"
                        value={eduForm.institution}
                        onChange={(e) => setEduForm({ ...eduForm, institution: e.target.value })}
                      />
                    </div>
                    <div>
                      <label className="sp-input-label">Board / University</label>
                      <input
                        type="text"
                        className="sp-input"
                        placeholder="e.g. State Board / Anna University"
                        value={eduForm.boardOrUniversity}
                        onChange={(e) => setEduForm({ ...eduForm, boardOrUniversity: e.target.value })}
                      />
                    </div>
                    <div>
                      <label className="sp-input-label">Stream / Course / Trade</label>
                      <input
                        type="text"
                        className="sp-input"
                        placeholder="e.g. Bio-Maths / Mechanical / B.E. CSE"
                        value={eduForm.streamOrCourse}
                        onChange={(e) => setEduForm({ ...eduForm, streamOrCourse: e.target.value })}
                      />
                    </div>
                    <div>
                      <label className="sp-input-label">Year of Passing *</label>
                      <input
                        type="text"
                        required
                        maxLength={4}
                        className="sp-input"
                        placeholder="e.g. 2025"
                        value={eduForm.yearOfPassing}
                        onChange={(e) =>
                          setEduForm({ ...eduForm, yearOfPassing: e.target.value.replace(/\D/g, '') })
                        }
                      />
                    </div>
                    <div style={{ display: 'flex', alignItems: 'flex-end' }}>
                      <button type="submit" className="btn-sp-save" style={{ width: '100%' }}>
                        {eduForm.id ? 'Update Record' : '+ Add Education Record'}
                      </button>
                    </div>
                  </div>
                </form>

                {profile.educationHistory.length > 0 && (
                  <div className="sp-modal-list">
                    {profile.educationHistory.map((edu) => (
                      <div key={edu.id} className="sp-doc-upload-row">
                        <div>
                          <div className="sp-doc-upload-title">
                            {edu.level} — {edu.institution}
                          </div>
                          <div className="sp-doc-upload-sub">
                            {edu.boardOrUniversity} • {edu.streamOrCourse} • Passed {edu.yearOfPassing}
                          </div>
                        </div>
                        <div className="sp-doc-upload-actions">
                          <button type="button" className="btn-sp-cancel" onClick={() => setEduForm(edu)}>
                            Edit
                          </button>
                          <button type="button" className="btn-sp-remove-doc" onClick={() => handleDeleteEducation(edu.id)}>
                            Delete
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <div className="sp-modal-footer">
                  <button type="button" className="btn-sp-save" onClick={() => setActiveEditSection(null)}>
                    Done
                  </button>
                </div>
              </div>
            )}

            {activeEditSection === 'results' && (
              <div className="sp-modal-form">
                <form onSubmit={handleAddOrUpdateResult} className="sp-sub-form-box">
                  <div className="sp-form-grid-2">
                    <div>
                      <label className="sp-input-label">Exam / Semester Title *</label>
                      <input
                        type="text"
                        required
                        className="sp-input"
                        placeholder="e.g. 12th Board / Semester 4"
                        value={resultForm.title}
                        onChange={(e) => setResultForm({ ...resultForm, title: e.target.value })}
                      />
                    </div>
                    <div>
                      <label className="sp-input-label">Link to Education Record</label>
                      <select
                        className="sp-input"
                        value={resultForm.linkedEducationId}
                        onChange={(e) => setResultForm({ ...resultForm, linkedEducationId: e.target.value })}
                      >
                        <option value="">Not Linked (General)</option>
                        {profile.educationHistory.map((edu) => (
                          <option key={edu.id} value={edu.id}>
                            {edu.level} — {edu.institution}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="sp-input-label">Total Marks / Grade</label>
                      <input
                        type="text"
                        className="sp-input"
                        placeholder="e.g. 520 / 600 or Grade A+"
                        value={resultForm.marksOrGrade}
                        onChange={(e) => setResultForm({ ...resultForm, marksOrGrade: e.target.value })}
                      />
                    </div>
                    <div>
                      <label className="sp-input-label">Percentage / CGPA *</label>
                      <input
                        type="text"
                        required
                        className="sp-input"
                        placeholder="e.g. 86.6% or 8.9 CGPA"
                        value={resultForm.percentageOrCgpa}
                        onChange={(e) => setResultForm({ ...resultForm, percentageOrCgpa: e.target.value })}
                      />
                    </div>
                    <div style={{ gridColumn: '1 / -1' }}>
                      <label className="sp-input-label">Subject Marks / Notes</label>
                      <input
                        type="text"
                        className="sp-input"
                        placeholder="e.g. Maths: 95, Physics: 88, Chemistry: 84"
                        value={resultForm.subjectNotes}
                        onChange={(e) => setResultForm({ ...resultForm, subjectNotes: e.target.value })}
                      />
                    </div>
                  </div>
                  <div style={{ marginTop: '12px', textAlign: 'right' }}>
                    <button type="submit" className="btn-sp-save">
                      {resultForm.id ? 'Update Result' : '+ Add Academic Result'}
                    </button>
                  </div>
                </form>

                {profile.academicResults.length > 0 && (
                  <div className="sp-modal-list">
                    {profile.academicResults.map((res) => (
                      <div key={res.id} className="sp-doc-upload-row">
                        <div>
                          <div className="sp-doc-upload-title">
                            {res.title} ({res.percentageOrCgpa})
                          </div>
                          <div className="sp-doc-upload-sub">
                            {res.marksOrGrade || '—'} {res.subjectNotes ? `• ${res.subjectNotes}` : ''}
                          </div>
                        </div>
                        <div className="sp-doc-upload-actions">
                          <button type="button" className="btn-sp-cancel" onClick={() => setResultForm(res)}>
                            Edit
                          </button>
                          <button type="button" className="btn-sp-remove-doc" onClick={() => handleDeleteResult(res.id)}>
                            Delete
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <div className="sp-modal-footer">
                  <button type="button" className="btn-sp-save" onClick={() => setActiveEditSection(null)}>
                    Done
                  </button>
                </div>
              </div>
            )}

            {activeEditSection === 'documents' && (
              <div className="sp-modal-form">
                <div className="sp-doc-upload-list">
                  {profile.documents.map((doc) => {
                    const isUploaded = doc.status === 'Uploaded';
                    return (
                      <div key={doc.id} className="sp-doc-upload-row sp-doc-upload-row-wrap">
                        <div style={{ flex: 1, minWidth: '210px' }}>
                          <div className="sp-doc-upload-title">{doc.label}</div>
                          <div className="sp-doc-upload-sub">
                            {isUploaded
                              ? `Uploaded: ${doc.fileName || 'Document attached'}`
                              : 'PDF, JPG, or PNG (Max 5MB)'}
                          </div>
                          <select
                            className="sp-input sp-doc-link-select"
                            value={doc.linkedEducationId || ''}
                            onChange={(e) => handleDocumentLinkChange(doc.id, e.target.value)}
                          >
                            <option value="">Link to Education Record (Optional)</option>
                            {profile.educationHistory.map((edu) => (
                              <option key={edu.id} value={edu.id}>
                                {edu.level} — {edu.institution}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="sp-doc-upload-actions">
                          <label className="btn-sp-upload-file">
                            {isUploaded ? 'Replace' : 'Upload File'}
                            <input
                              type="file"
                              accept=".pdf,.jpg,.jpeg,.png"
                              hidden
                              onChange={(e) => handleDocumentFileChange(doc.id, e)}
                            />
                          </label>
                          {isUploaded && (
                            <button type="button" className="btn-sp-remove-doc" onClick={() => handleRemoveDocument(doc.id)}>
                              Remove
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                <form onSubmit={handleAddCustomDocument} className="sp-add-doc-row">
                  <input
                    type="text"
                    className="sp-input"
                    placeholder="Add another certificate (e.g. Diploma Provisional, Transfer Certificate)"
                    value={newDocLabel}
                    onChange={(e) => setNewDocLabel(e.target.value)}
                  />
                  <button type="submit" className="btn-sp-cancel">
                    + Add Document
                  </button>
                </form>

                <div className="sp-modal-footer">
                  <button type="button" className="btn-sp-save" onClick={() => setActiveEditSection(null)}>
                    Done
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ==================== PREVIEW PROFILE MODAL ==================== */}
      {isPreviewOpen && (
        <div
          className="sp-modal-overlay"
          onClick={() => setIsPreviewOpen(false)}
          role="dialog"
          aria-modal="true"
        >
          <div className="sp-modal-box sp-preview-box" onClick={(e) => e.stopPropagation()}>
            <div className="sp-modal-header">
              <h3 className="sp-preview-title">Student Profile Summary</h3>
              <button
                type="button"
                className="sp-modal-close"
                onClick={() => setIsPreviewOpen(false)}
              >
                ✕
              </button>
            </div>

            <div className="sp-preview-body">
              <div className="sp-preview-block">
                <h4>1. Personal Profile</h4>
                <p>
                  <strong>Name:</strong> {profile.personal.fullName || '—'} |{' '}
                  <strong>DOB:</strong> {formatDisplayDate(profile.personal.dateOfBirth)} |{' '}
                  <strong>Gender:</strong> {profile.personal.gender || '—'}
                </p>
                <p>
                  <strong>Mobile:</strong> {profile.personal.mobileNumber || '—'} |{' '}
                  <strong>Email:</strong> {profile.personal.email || '—'}
                </p>
              </div>

              <div className="sp-preview-block">
                <h4>2. Education History ({profile.educationHistory.length})</h4>
                {profile.educationHistory.length === 0 ? (
                  <p>No education records added.</p>
                ) : (
                  <ul className="sp-preview-doc-list">
                    {profile.educationHistory.map((edu) => (
                      <li key={edu.id}>
                        <strong>{edu.level}:</strong> {edu.institution} ({edu.yearOfPassing})
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="sp-preview-block">
                <h4>3. Academic Results ({profile.academicResults.length})</h4>
                {profile.academicResults.length === 0 ? (
                  <p>No academic results added.</p>
                ) : (
                  <ul className="sp-preview-doc-list">
                    {profile.academicResults.map((res) => (
                      <li key={res.id}>
                        <strong>{res.title}:</strong> {res.percentageOrCgpa}{' '}
                        {res.marksOrGrade ? `(${res.marksOrGrade})` : ''}
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="sp-preview-block">
                <h4>4. Documents ({uploadedDocsCount}/{profile.documents.length} Uploaded)</h4>
                <ul className="sp-preview-doc-list">
                  {profile.documents.map((doc) => (
                    <li key={doc.id}>
                      {doc.label}: <strong>{doc.status}</strong>
                      {doc.linkedEducationId ? ` — Linked to ${getEducationLabelById(doc.linkedEducationId)}` : ''}
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="sp-modal-footer">
              <button type="button" className="btn-sp-save" onClick={() => setIsPreviewOpen(false)}>
                Close Preview
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================== DELETE ACCOUNT CONFIRMATION MODAL ==================== */}
      {showDeleteConfirm && (
        <div
          className="sp-modal-overlay"
          onClick={() => setShowDeleteConfirm(false)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="sp-delete-title"
        >
          <div className="sp-delete-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="sp-delete-icon-circle" aria-hidden="true">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#e11d48" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="3 6 5 6 21 6" />
                <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                <line x1="10" y1="11" x2="10" y2="17" />
                <line x1="14" y1="11" x2="14" y2="17" />
              </svg>
            </div>

            <h3 id="sp-delete-title" className="sp-delete-title">
              Delete Student Account?
            </h3>
            <p className="sp-delete-desc">
              This will permanently remove all your personal details, education history, academic
              results, uploaded documents, applications, and saved wishlist items.
            </p>

            <div className="sp-delete-actions">
              <button type="button" className="btn-sp-cancel" onClick={() => setShowDeleteConfirm(false)}>
                Cancel
              </button>
              <button type="button" className="btn-sp-danger-confirm" onClick={handleConfirmDeleteAccount}>
                Yes, Delete Account
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}