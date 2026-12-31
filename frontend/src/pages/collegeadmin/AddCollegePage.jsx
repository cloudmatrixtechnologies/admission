import React, { useState, useEffect } from 'react';
import './AddCollegePage.css';
import CoursesOfferedPage from './CoursesOfferedPage';
import PlacementSupportPage from './PlacementSupportPage';
import FacilitiesPage from './FacilitiesPage';
import UploadImagesPage from './UploadImagesPage';
import CollegeViewDetailsPage from './CollegeViewDetailsPage';
import { collegeApi } from '../../services/collegeApi';

const TOTAL_STEPS = 5;

const VALID_CATEGORIES = [
  'Engineering',
  'Arts & Science',
  'Diploma',
  'ITI',
  'Paramedical',
  'Polytechnic',
];

const TAMIL_NADU_DISTRICTS = [
  'Ariyalur',
  'Chengalpattu',
  'Chennai',
  'Coimbatore',
  'Cuddalore',
  'Dharmapuri',
  'Dindigul',
  'Erode',
  'Kallakurichi',
  'Kanchipuram',
  'Kanniyakumari',
  'Karur',
  'Krishnagiri',
  'Madurai',
  'Mayiladuthurai',
  'Nagapattinam',
  'Namakkal',
  'Nilgiris',
  'Perambalur',
  'Pudukkottai',
  'Ramanathapuram',
  'Ranipet',
  'Salem',
  'Sivaganga',
  'Tenkasi',
  'Thanjavur',
  'Theni',
  'Thoothukudi',
  'Tiruchirappalli',
  'Tirunelveli',
  'Tirupathur',
  'Tiruppur',
  'Tiruvallur',
  'Tiruvannamalai',
  'Tiruvarur',
  'Vellore',
  'Viluppuram',
  'Virudhunagar',
];

const DUMMY_COLLEGE_INFO = {
  collegeName: 'AVS Engineering College',
  collegeCode: 'ABC-ENG-001',
  collegeType: 'Private',
  category: 'Engineering',
  establishedYear: '2004',
  affiliatedUniversity: 'Anna University',
  approvedBy: 'AICTE',
  collegeLocation: 'Salem',
  shortDescription:
    'Premier engineering institution offering industry-aligned programs, modern laboratories, experienced faculty, and strong placement support.',
  collegePhone: '0427-2820555',
  officialEmail: 'info@avsenggcollege.edu.in',
  website: 'www.avsenggcollege.edu.in',
  fullAddress: 'Military Road, Ammapet, Salem, Tamil Nadu 636003',
  socialLinks: {
    instagram: 'https://instagram.com/avsengineeringcollege',
    facebook: 'https://facebook.com/avsengineeringcollege',
    linkedin: 'https://linkedin.com/company/avs-engineering-college',
    youtube: 'https://youtube.com/@avsengineeringcollege',
  },
};

const INITIAL_FORM = {
  ...DUMMY_COLLEGE_INFO,
  courses: [
    {
      id: 1,
      degree: 'B.E',
      courseName: 'Computer Science and Engineering',
      duration: '4 Years',
      seats: 60,
      courseDescription:
        'Core computer science, algorithms, software engineering, and system design curriculum.',
      eligibilityCriteria: '10+2 with Physics, Chemistry & Mathematics (minimum 50% marks).',
      totalCourseFee: '56500',
      feeFrequency: 'Per Year',
    },
    {
      id: 2,
      degree: 'B.Tech',
      courseName: 'Information Technology',
      duration: '4 Years',
      seats: 60,
      courseDescription:
        'Focuses on cloud computing, networks, full-stack systems, and enterprise IT.',
      eligibilityCriteria: '10+2 with Mathematics & Science (minimum 50% aggregate).',
      totalCourseFee: '55000',
      feeFrequency: 'Per Year',
    },
    {
      id: 3,
      degree: 'MBA',
      courseName: 'Master of Business Administration',
      duration: '2 Years',
      seats: 120,
      courseDescription:
        'Management program covering finance, marketing, operations, and analytics.',
      eligibilityCriteria: 'Any UG degree (3-year or 4-year) with valid entrance/merit score.',
      totalCourseFee: '120000',
      feeFrequency: 'Per Year',
    },
  ],
  placementData: null,
  facilitiesData: null,
  imagesData: null,
  placementSupport: '',
  totalStudents: '',
  facultyCount: '',
  totalDepartments: '',
  facilities: {
    hostelBoysGirls: true,
    transportFacility: true,
    library: true,
    cafeteria: false,
    sportsFacilities: false,
    wifiCampus: true,
  },
  coverImageUrl: '',
  galleryUrlsText: '',
};

const buildBackendCollegePayload = (data) => {
  const rawAddress = (data.fullAddress || '').trim();
  const pincodeMatch = rawAddress.match(/\b([0-9]{6})\b/);
  const cleanPhone = String(data.collegePhone || '').replace(/[^\d+]/g, '');

  const payload = {
    collegeName: (data.collegeName || '').trim(),
    category: VALID_CATEGORIES.includes(data.category)
      ? data.category
      : 'Engineering',
    description: (data.shortDescription || '').trim(),
    address: rawAddress || data.collegeLocation || 'Tamil Nadu',
    district: (data.collegeLocation || 'Salem').trim(),
    state: 'Tamil Nadu',
    ...(pincodeMatch ? { pincode: pincodeMatch[1] } : {}),
    ...(cleanPhone.length >= 10 ? { mobileNumber: cleanPhone } : {}),
    ...(data.officialEmail ? { email: data.officialEmail.trim() } : {}),
    ...(data.website ? { website: data.website.trim() } : {}),
    ...(data.establishedYear
      ? { establishedYear: Number(data.establishedYear) }
      : {}),
    ...(data.affiliatedUniversity
      ? { affiliation: data.affiliatedUniversity.trim() }
      : {}),
  };

  // Map Facilities toggles -> backend collegeFacilitySchema array
  const facilitiesObj =
    data.facilitiesData?.campusFacilities || data.facilities || {};
  const mappedFacilities = Object.entries(facilitiesObj)
    .filter(([, enabled]) => Boolean(enabled))
    .map(([key]) => ({
      facilityName: key
        .replace(/([A-Z])/g, ' $1')
        .replace(/^./, (s) => s.toUpperCase())
        .trim(),
      available: true,
    }));

  if (mappedFacilities.length > 0) {
    payload.facilities = mappedFacilities;
  }

  // Map Courses (only items with a valid 24-char MongoDB Course _id)
  const mappedCourses = (Array.isArray(data.courses) ? data.courses : [])
    .filter((c) => /^[0-9a-fA-F]{24}$/.test(String(c.courseId || c.course || '')))
    .map((c) => ({
      course: c.courseId || c.course,
      courseFees:
        Number(String(c.totalCourseFee || '').replace(/[^\d]/g, '')) || 0,
      availableSeats: Number(c.seats) || 0,
      eligibility: (c.eligibilityCriteria || '').trim(),
      courseDescription: (c.courseDescription || '').trim(),
      status: 'active',
    }));

  if (mappedCourses.length > 0) {
    payload.coursesOffered = mappedCourses;
  }

  return payload;
};

export default function AddCollegePage({
  initialStep = 1,
  onStepChange,
  onCancel,
  onCollegeSaved,
  onCollegeNameChange,
  onSetAdminBackground,
}) {
  const [activeStep, setActiveStep] = useState(initialStep);
  const [formData, setFormData] = useState(INITIAL_FORM);
  const [changedFields, setChangedFields] = useState({});
  const [isEditMode, setIsEditMode] = useState(false);
  const [savedProfileView, setSavedProfileView] = useState(null);
  const [saving, setSaving] = useState(false);
  const [apiError, setApiError] = useState('');
  const [apiSuccess, setApiSuccess] = useState('');
  const [savedCollegeId, setSavedCollegeId] = useState(null);

  useEffect(() => {
    setActiveStep(initialStep);
  }, [initialStep]);

  const goToStep = (stepNumber) => {
    setActiveStep(stepNumber);
    if (typeof onStepChange === 'function') {
      onStepChange(stepNumber);
    }
  };

  // Updates ONLY the specific field that changed while keeping other fields untouched
  const handleFieldChange = (field, value) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));

    setChangedFields((prev) => ({
      ...prev,
      [field]: value !== DUMMY_COLLEGE_INFO[field],
    }));

    if (field === 'collegeName' && typeof onCollegeNameChange === 'function') {
      onCollegeNameChange(value);
    }
  };

  // Updates ONLY the specific social media field that changed
  const handleSocialChange = (platform, value) => {
    setFormData((prev) => ({
      ...prev,
      socialLinks: {
        ...prev.socialLinks,
        [platform]: value,
      },
    }));

    setChangedFields((prev) => ({
      ...prev,
      [`socialLinks.${platform}`]:
        value !== (DUMMY_COLLEGE_INFO.socialLinks[platform] || ''),
    }));
  };

  const handleSetAdminBg = (bgUrl) => {
    setFormData((prev) => ({
      ...prev,
      imagesData: {
        ...(prev.imagesData || {}),
        adminBackgroundImage: bgUrl,
      },
    }));

    if (typeof onSetAdminBackground === 'function') {
      onSetAdminBackground(bgUrl);
    }

    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent('setCollegeAdminBackground', { detail: bgUrl })
      );
    }
  };

  const handleResetOrCancel = () => {
    setFormData(INITIAL_FORM);
    setChangedFields({});
    setIsEditMode(false);
    setSavedProfileView(null);
    setApiError('');
    setApiSuccess('');
    setSavedCollegeId(null);
    goToStep(1);
    if (typeof onCancel === 'function') {
      onCancel();
    }
  };

  // Saves to backend (POST /api/colleges or PATCH /api/colleges/:collegeId)
  const persistCollegeData = async (openViewPage = true, nextData = formData) => {
    setApiError('');
    setApiSuccess('');
    setSaving(true);

    const mergedData = {
      ...DUMMY_COLLEGE_INFO,
      ...nextData,
    };

    Object.keys(changedFields).forEach((key) => {
      if (changedFields[key]) {
        if (key.startsWith('socialLinks.')) {
          const platform = key.split('.')[1];
          mergedData.socialLinks = {
            ...DUMMY_COLLEGE_INFO.socialLinks,
            ...(nextData.socialLinks || {}),
            [platform]: nextData.socialLinks?.[platform] ?? '',
          };
        } else {
          mergedData[key] = nextData[key];
        }
      }
    });

    const localPayload = {
      ...mergedData,
      collegeName: (mergedData.collegeName || '').trim(),
      collegeCode: (mergedData.collegeCode || '').trim().toUpperCase(),
      totalStudents: Number(mergedData.totalStudents) || 0,
      facultyCount: Number(mergedData.facultyCount) || 0,
      totalDepartments: Number(mergedData.totalDepartments) || 0,
    };

    try {
      const backendPayload = buildBackendCollegePayload(localPayload);
      const res = savedCollegeId
        ? await collegeApi.updateCollege(savedCollegeId, backendPayload)
        : await collegeApi.createCollege(backendPayload);

      const savedDoc = res?.data || {};
      const newId = savedDoc._id || savedCollegeId;
      setSavedCollegeId(newId);

      // Upload cover, thumbnail & gallery images while college is still "pending"
      const imgData = nextData.imagesData || {};
      const hasCoverFile = imgData.coverFile instanceof File;
      const validGalleryFiles = Array.isArray(imgData.galleryFiles)
        ? imgData.galleryFiles.filter((f) => f instanceof File).slice(0, 8)
        : [];

      if (newId && (hasCoverFile || validGalleryFiles.length > 0)) {
        const fd = new FormData();
        if (hasCoverFile) {
          fd.append('coverImage', imgData.coverFile);
          fd.append('thumbnailImage', imgData.coverFile);
        }
        validGalleryFiles.forEach((file) => {
          fd.append('galleryImages', file);
        });
        await collegeApi.uploadImages(newId, fd);
      }

      const finalViewData = {
        ...localPayload,
        ...savedDoc,
        _id: newId,
      };

      setFormData(finalViewData);
      setChangedFields({});
      setIsEditMode(false);
      setApiSuccess(
        res?.message ||
          'College & images submitted successfully. Waiting for Super Admin approval.'
      );

      if (openViewPage) {
        setSavedProfileView(finalViewData);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }

      if (typeof onCollegeSaved === 'function') {
        onCollegeSaved(finalViewData);
      }
    } catch (err) {
      setApiError(err?.message || 'Failed to save college to backend.');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveCollege = (e) => {
    e.preventDefault();
    persistCollegeData(true, formData);
  };

  const handleEditFromView = () => {
    if (savedProfileView) {
      setFormData({
        ...INITIAL_FORM,
        ...savedProfileView,
        socialLinks: {
          ...INITIAL_FORM.socialLinks,
          ...(savedProfileView.socialLinks || {}),
        },
        facilities: {
          ...INITIAL_FORM.facilities,
          ...(savedProfileView.facilities || {}),
        },
      });
    }
    setSavedProfileView(null);
    setIsEditMode(true);
    goToStep(1);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Show Edit button only on CollegeViewDetailsPage after saving
  if (savedProfileView) {
    return (
      <CollegeViewDetailsPage
        collegeData={savedProfileView}
        showEditButton={true}
        onEditCollege={handleEditFromView}
        onBackToDashboard={onCancel}
      />
    );
  }

  const descLength = (formData.shortDescription || '').length;

  return (
    <div className="anc-container">
      {/* Header */}
      <div className="anc-top-header">
        <div>
          <h1 className="anc-title">
            {isEditMode ? 'Edit College Profile' : 'Add New College'}
          </h1>
          <p className="anc-subtitle">
            Create a new college profile by completing the following sections.
          </p>
        </div>
      </div>

      {apiError && (
        <div
          style={{
            color: '#b91c1c',
            background: '#fee2e2',
            padding: '10px 14px',
            borderRadius: '8px',
            marginBottom: '12px',
            fontSize: '13px',
            fontWeight: 600,
          }}
        >
          {apiError}
        </div>
      )}

      {apiSuccess && (
        <div
          style={{
            color: '#15803d',
            background: '#dcfce7',
            padding: '10px 14px',
            borderRadius: '8px',
            marginBottom: '12px',
            fontSize: '13px',
            fontWeight: 600,
          }}
        >
          {apiSuccess}
        </div>
      )}

      <form onSubmit={handleSaveCollege} className="anc-form-stack">
        {/* STEP 1: COLLEGE INFORMATION */}
        {activeStep === 1 && (
          <>
            <div className="anc-section-intro">
              <div className="anc-section-intro-icon">🏛️</div>
              <div>
                <h2 className="anc-section-main-title">College Information</h2>
                <p className="anc-section-main-sub">
                  Enter the basic and contact details of the college.
                </p>
              </div>
            </div>

            <section className="anc-card">
              <h3 className="anc-card-heading">
                <span className="anc-heading-icon">📄</span>
                <span>Basic Information</span>
              </h3>

              <div className="anc-grid-3">
                <div className="anc-field">
                  <label className="anc-label">College Name *</label>
                  <input
                    type="text"
                    value={formData.collegeName}
                    onChange={(e) => handleFieldChange('collegeName', e.target.value)}
                    placeholder="Enter college name"
                    className="anc-input"
                  />
                </div>

                <div className="anc-field">
                  <label className="anc-label">College Code *</label>
                  <input
                    type="text"
                    value={formData.collegeCode}
                    onChange={(e) => handleFieldChange('collegeCode', e.target.value)}
                    placeholder="e.g. SVC001"
                    className="anc-input"
                  />
                </div>

                <div className="anc-field">
                  <label className="anc-label">College Type *</label>
                  <div className="anc-radio-group">
                    <label className="anc-radio-item">
                      <input
                        type="radio"
                        name="collegeType"
                        checked={formData.collegeType === 'Private'}
                        onChange={() => handleFieldChange('collegeType', 'Private')}
                      />
                      <span>Private</span>
                    </label>
                    <label className="anc-radio-item">
                      <input
                        type="radio"
                        name="collegeType"
                        checked={formData.collegeType === 'Government'}
                        onChange={() => handleFieldChange('collegeType', 'Government')}
                      />
                      <span>Government</span>
                    </label>
                  </div>
                </div>
              </div>

              <div className="anc-grid-2-split">
                <div className="anc-left-col-stack">
                  <div className="anc-field">
                    <label className="anc-label">Established Year *</label>
                    <input
                      type="text"
                      value={formData.establishedYear}
                      onChange={(e) =>
                        handleFieldChange('establishedYear', e.target.value)
                      }
                      placeholder="e.g. 2004"
                      className="anc-input"
                    />
                  </div>

                  <div className="anc-field">
                    <label className="anc-label">Affiliated University *</label>
                    <select
                      value={formData.affiliatedUniversity}
                      onChange={(e) =>
                        handleFieldChange('affiliatedUniversity', e.target.value)
                      }
                      className="anc-select"
                    >
                      <option value="">Select university</option>
                      <option value="Anna University">Anna University</option>
                      <option value="Periyar University">Periyar University</option>
                      <option value="Bharathiar University">Bharathiar University</option>
                      <option value="Autonomous">Autonomous</option>
                    </select>
                  </div>

                  <div className="anc-field">
                    <label className="anc-label">College Location *</label>
                    <select
                      value={formData.collegeLocation}
                      onChange={(e) =>
                        handleFieldChange('collegeLocation', e.target.value)
                      }
                      className="anc-select"
                    >
                      <option value="">Select district</option>
                      {TAMIL_NADU_DISTRICTS.map((district) => (
                        <option key={district} value={district}>
                          {district}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="anc-field anc-desc-col">
                  <label className="anc-label">Short Description *</label>
                  <textarea
                    maxLength={500}
                    value={formData.shortDescription}
                    onChange={(e) =>
                      handleFieldChange('shortDescription', e.target.value)
                    }
                    placeholder="Brief description about the college (vision, mission, infrastructure, etc.)"
                    className="anc-textarea"
                  />
                  <span className="anc-char-count">{descLength} / 500</span>
                </div>
              </div>
            </section>

            <div className="anc-bottom-grid-2">
              <section className="anc-card">
                <h3 className="anc-card-heading">
                  <span className="anc-heading-icon">📞</span>
                  <span>Contact Information</span>
                </h3>

                <div className="anc-grid-2">
                  <div className="anc-field">
                    <label className="anc-label">College Phone *</label>
                    <input
                      type="text"
                      value={formData.collegePhone}
                      onChange={(e) =>
                        handleFieldChange('collegePhone', e.target.value)
                      }
                      placeholder="0427-1234567"
                      className="anc-input"
                    />
                  </div>

                  <div className="anc-field">
                    <label className="anc-label">Official Email *</label>
                    <input
                      type="email"
                      value={formData.officialEmail}
                      onChange={(e) =>
                        handleFieldChange('officialEmail', e.target.value)
                      }
                      placeholder="info@college.edu.in"
                      className="anc-input"
                    />
                  </div>
                </div>

                <div className="anc-grid-2 anc-mt-14">
                  <div className="anc-field">
                    <label className="anc-label">Website</label>
                    <input
                      type="text"
                      value={formData.website}
                      onChange={(e) => handleFieldChange('website', e.target.value)}
                      placeholder="www.college.edu.in"
                      className="anc-input"
                    />
                  </div>

                  <div className="anc-field">
                    <label className="anc-label">Full Address *</label>
                    <input
                      type="text"
                      value={formData.fullAddress}
                      onChange={(e) =>
                        handleFieldChange('fullAddress', e.target.value)
                      }
                      placeholder="Enter full address with pincode"
                      className="anc-input"
                    />
                  </div>
                </div>
              </section>

              <section className="anc-card">
                <h3 className="anc-card-heading">
                  <span className="anc-heading-icon">🔗</span>
                  <span>Social Media Links</span>
                </h3>

                <div className="anc-social-list">
                  <div className="anc-social-row">
                    <span className="anc-social-logo-badge ig" title="Instagram" aria-label="Instagram">
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                        <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                        <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                        <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
                      </svg>
                    </span>
                    <input
                      type="text"
                      value={formData.socialLinks.instagram}
                      onChange={(e) => handleSocialChange('instagram', e.target.value)}
                      placeholder="https://instagram.com/yourcollege"
                      className="anc-input"
                    />
                  </div>

                  <div className="anc-social-row">
                    <span className="anc-social-logo-badge fb" title="Facebook" aria-label="Facebook">
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M14 13.5h2.5l1-4H14v-2c0-1.03 0-2 2-2h1.5V2.14c-.326-.043-1.557-.14-2.857-.14C11.928 2 10 3.657 10 6.7v2.8H7v4h3V22h4v-8.5z" />
                      </svg>
                    </span>
                    <input
                      type="text"
                      value={formData.socialLinks.facebook}
                      onChange={(e) => handleSocialChange('facebook', e.target.value)}
                      placeholder="https://facebook.com/yourcollege"
                      className="anc-input"
                    />
                  </div>

                  <div className="anc-social-row">
                    <span className="anc-social-logo-badge li" title="LinkedIn" aria-label="LinkedIn">
                      <svg width="19" height="19" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M6.94 8.5H3.56V19.5H6.94V8.5ZM5.25 3.5C4.14 3.5 3.25 4.39 3.25 5.5C3.25 6.6 4.14 7.5 5.25 7.5C6.35 7.5 7.25 6.6 7.25 5.5C7.25 4.39 6.35 3.5 5.25 3.5ZM20.44 13.02C20.44 9.88 18.76 8.22 16.16 8.22C14.37 8.22 13.48 9.2 13.02 9.93V8.5H9.65C9.7 9.48 9.65 19.5 9.65 19.5H13.02V13.36C13.02 13.02 13.05 12.69 13.15 12.45C13.42 11.78 14.03 11.09 15.07 11.09C16.41 11.09 17.06 12.11 17.06 13.6V19.5H20.44V13.02Z" />
                      </svg>
                    </span>
                    <input
                      type="text"
                      value={formData.socialLinks.linkedin}
                      onChange={(e) => handleSocialChange('linkedin', e.target.value)}
                      placeholder="https://linkedin.com/company/yourcollege"
                      className="anc-input"
                    />
                  </div>

                  <div className="anc-social-row">
                    <span className="anc-social-logo-badge yt" title="YouTube" aria-label="YouTube">
                      <svg width="21" height="21" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M21.58 7.19a2.75 2.75 0 0 0-1.94-1.95C17.93 4.78 12 4.78 12 4.78s-5.93 0-7.64.46A2.75 2.75 0 0 0 2.42 7.19 28.8 28.8 0 0 0 2 12a28.8 28.8 0 0 0 .42 4.81 2.75 2.75 0 0 0 1.94 1.95c1.71.46 7.64.46 7.64.46s5.93 0 7.64-.46a2.75 2.75 0 0 0 1.94-1.95A28.8 28.8 0 0 0 22 12a28.8 28.8 0 0 0-.42-4.81ZM10 15.02V8.98L15.2 12 10 15.02Z" />
                      </svg>
                    </span>
                    <input
                      type="text"
                      value={formData.socialLinks.youtube}
                      onChange={(e) => handleSocialChange('youtube', e.target.value)}
                      placeholder="https://youtube.com/@yourcollege"
                      className="anc-input"
                    />
                  </div>
                </div>
              </section>
            </div>
          </>
        )}

        {/* STEP 2: COURSES OFFERED */}
        {activeStep === 2 && (
          <CoursesOfferedPage
            courses={formData.courses}
            placementData={formData.placementData}
            academicYears={formData.placementData?.academicYears}
            onPlacementChange={(updatedPlacement) =>
              handleFieldChange('placementData', updatedPlacement)
            }
            onCoursesChange={(updatedCourses) =>
              handleFieldChange('courses', updatedCourses)
            }
            onBack={() => goToStep(1)}
            onPrevious={() => goToStep(1)}
            onNext={() => goToStep(3)}
          />
        )}

        {/* STEP 3: PLACEMENT SUPPORT */}
        {activeStep === 3 && (
          <PlacementSupportPage
            placementData={formData.placementData}
            onPlacementChange={(updatedPlacement) =>
              handleFieldChange('placementData', updatedPlacement)
            }
            onSave={(updatedPlacement) => {
              const nextPlacement = updatedPlacement || formData.placementData;
              const nextForm = {
                ...formData,
                placementData: nextPlacement,
              };
              setFormData(nextForm);
              if (typeof onCollegeSaved === 'function') {
                onCollegeSaved(nextForm);
              }
            }}
            onBack={() => goToStep(2)}
            onCancel={handleResetOrCancel}
            onNext={() => goToStep(4)}
          />
        )}

        {/* STEP 4: FACILITIES */}
        {activeStep === 4 && (
          <FacilitiesPage
            facilitiesData={formData.facilitiesData}
            onFacilitiesChange={(updatedFacilities) =>
              handleFieldChange('facilitiesData', updatedFacilities)
            }
            onSave={() => persistCollegeData(true, formData)}
            onBack={() => goToStep(3)}
            onNext={() => goToStep(5)}
          />
        )}

        {/* STEP 5: UPLOAD IMAGES */}
        {activeStep === 5 && (
          <UploadImagesPage
            imagesData={formData.imagesData}
            collegeName={formData.collegeName}
            onImagesChange={(updatedImages) =>
              handleFieldChange('imagesData', updatedImages)
            }
            onSetAdminBackground={handleSetAdminBg}
            onSave={(updatedImages) => {
              const nextForm = { ...formData, imagesData: updatedImages };
              persistCollegeData(true, nextForm);
            }}
            onBack={() => goToStep(4)}
            onCancel={handleResetOrCancel}
            onSaveAndNext={(updatedImages) => {
              const nextForm = { ...formData, imagesData: updatedImages };
              persistCollegeData(true, nextForm);
            }}
          />
        )}

        {/* Footer Buttons (Steps 2, 3, 4, 5 have their own footers) */}
        {activeStep !== 2 &&
          activeStep !== 3 &&
          activeStep !== 4 &&
          activeStep !== 5 && (
            <div className="anc-footer-actions">
              <button
                type="button"
                onClick={() => goToStep(Math.max(1, activeStep - 1))}
                disabled={activeStep === 1 || saving}
                className="anc-cancel-btn"
              >
                ← Previous
              </button>

              <button
                type="button"
                onClick={() => persistCollegeData(true, formData)}
                disabled={saving}
                className="anc-save-btn"
              >
                {saving ? 'Saving...' : 'Save'}
              </button>

              {activeStep < TOTAL_STEPS ? (
                <button
                  type="button"
                  onClick={() => goToStep(activeStep + 1)}
                  disabled={saving}
                  className="anc-next-btn"
                >
                  <span>Next</span>
                  <span>→</span>
                </button>
              ) : (
                <button type="submit" disabled={saving} className="anc-next-btn">
                  <span>{saving ? 'Saving...' : 'Save College'}</span>
                </button>
              )}
            </div>
          )}
      </form>
    </div>
  );
}