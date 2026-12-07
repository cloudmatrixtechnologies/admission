import React, { useState, useRef } from 'react';
import './CoursesOfferedPage.css';

const MIN_VIDEO_SECONDS = 30;

const INITIAL_COURSES = [
  {
    id: 1,
    degree: 'B.E',
    courseName: 'Computer Science and Engineering',
    duration: '4 Years',
    seats: 60,
    courseDescription:
      'Core computer science, algorithms, software engineering, and system design curriculum.',
    groupDetails:
      'B.E Computer Science & Engineering (CSE) — Core software systems & full-stack development.',
    courseBenefits:
      'Broadest software engineering, product development, and full-stack career opportunities.',
    eligibilityCriteria: '10+2 with Physics, Chemistry & Mathematics (minimum 50% marks).',
    totalCourseFee: '56500',
    feeFrequency: 'Per Year',
    videoClip: null,
  },
  {
    id: 2,
    degree: 'B.Tech',
    courseName: 'Information Technology',
    duration: '4 Years',
    seats: 60,
    courseDescription:
      'Focuses on cloud computing, networks, full-stack systems, and enterprise IT.',
    groupDetails:
      'B.Tech Information Technology (IT) — Cloud infrastructure, DevOps & enterprise software.',
    courseBenefits:
      'Strong placement support in IT services, cloud operations, and software development.',
    eligibilityCriteria: '10+2 with Mathematics & Science (minimum 50% aggregate).',
    totalCourseFee: '55000',
    feeFrequency: 'Per Year',
    videoClip: null,
  },
  {
    id: 3,
    degree: 'MBA',
    courseName: 'Master of Business Administration',
    duration: '2 Years',
    seats: 120,
    courseDescription:
      'Management program covering finance, marketing, operations, and analytics.',
    groupDetails:
      'MBA — Finance, Marketing, HR, Operations & Business Analytics specialization.',
    courseBenefits:
      'Opens management trainee, business analyst, marketing, and corporate operations roles.',
    eligibilityCriteria: 'Any UG degree (3-year or 4-year) with valid entrance/merit score.',
    totalCourseFee: '120000',
    feeFrequency: 'Per Year',
    videoClip: null,
  },
];

const INITIAL_GROUP_BENEFITS_LIST = [
  {
    id: 'gb-1',
    groupName: 'AI & Data Science (AIDS)',
    details:
      'Specialized curriculum in AI, ML, Python, Data Science & analytics labs.',
    benefits:
      'High-demand AI/ML & Data Scientist roles, product & tech placements, analytics career scope.',
  },
  {
    id: 'gb-2',
    groupName: 'Computer Science (CSE)',
    details:
      'Core CS fundamentals, algorithms, software engineering, DBMS & web/cloud systems.',
    benefits:
      'Wide software developer, SDE, and full-stack opportunities across top recruiters.',
  },
];

const INITIAL_OVERALL_PLACEMENTS = [
  {
    id: 'op-1',
    groupName: 'AI & Data Science (AIDS)',
    placedCount: '56',
    totalBatch: '60',
    placementNote: 'Placed in Zoho, TCS, Infosys & Analytics roles',
  },
  {
    id: 'op-2',
    groupName: 'Computer Science (CSE)',
    placedCount: '58',
    totalBatch: '60',
    placementNote: 'Placed across product & IT service recruiters',
  },
  {
    id: 'op-3',
    groupName: 'Information Technology (IT)',
    placedCount: '55',
    totalBatch: '60',
    placementNote: 'Placed in IT & cloud infrastructure teams',
  },
];

export default function CoursesOfferedPage({
  courses: externalCourses,
  onCoursesChange,
  onBack,
  onPrevious,
  onNext,
}) {
  const [internalCourses, setInternalCourses] = useState(INITIAL_COURSES);
  const coursesList = Array.isArray(externalCourses) ? externalCourses : internalCourses;

  const updateCourses = (nextList) => {
    if (typeof onCoursesChange === 'function') {
      onCoursesChange(nextList);
    } else {
      setInternalCourses(nextList);
    }
  };

  // Top 4 inputs for Add New Course box
  const [degree, setDegree] = useState('');
  const [courseName, setCourseName] = useState('');
  const [duration, setDuration] = useState('');
  const [seats, setSeats] = useState('');

  // Sub-tabs: 'description' | 'benefits' | 'placements' | 'eligibility' | 'fees' | 'video'
  const [activeSubTab, setActiveSubTab] = useState('description');

  // Course Description tab state
  const [courseDescription, setCourseDescription] = useState('');

  // Separate Course Benefits box state + list
  const [benefitGroupName, setBenefitGroupName] = useState('');
  const [groupDetailsText, setGroupDetailsText] = useState('');
  const [groupBenefitsText, setGroupBenefitsText] = useState('');
  const [groupBenefitsList, setGroupBenefitsList] = useState(
    INITIAL_GROUP_BENEFITS_LIST
  );

  // Separate Overall College Group Placements box state + list
  const [placedGroupName, setPlacedGroupName] = useState('');
  const [placedStudentsCount, setPlacedStudentsCount] = useState('');
  const [totalStudentsCount, setTotalStudentsCount] = useState('');
  const [placementRemarks, setPlacementRemarks] = useState('');
  const [overallPlacements, setOverallPlacements] = useState(
    INITIAL_OVERALL_PLACEMENTS
  );

  // Eligibility & Fees state
  const [eligibilityCriteria, setEligibilityCriteria] = useState('');
  const [totalCourseFee, setTotalCourseFee] = useState('');
  const [feeFrequency, setFeeFrequency] = useState('Per Year');

  // Video Clip state (Minimum 30 seconds required)
  const [videoTitle, setVideoTitle] = useState('');
  const [videoUrlInput, setVideoUrlInput] = useState('');
  const [videoSrc, setVideoSrc] = useState('');
  const [videoDurationSec, setVideoDurationSec] = useState(0);
  const [watchedSeconds, setWatchedSeconds] = useState(0);
  const [isMin30Completed, setIsMin30Completed] = useState(false);
  const [videoError, setVideoError] = useState('');
  const videoFileRef = useRef(null);
  const videoPlayerRef = useRef(null);

  const [editingId, setEditingId] = useState(null);
  const [viewingCourse, setViewingCourse] = useState(null);
  const [statusBanner, setStatusBanner] = useState('');

  const addNewCourseBoxRef = useRef(null);
  const degreeInputRef = useRef(null);

  const resetVideoTracker = () => {
    setWatchedSeconds(0);
    setIsMin30Completed(false);
    setVideoError('');
  };

  const focusAddNewCourseBox = () => {
    setEditingId(null);
    setActiveSubTab('description');
    if (addNewCourseBoxRef.current) {
      addNewCourseBoxRef.current.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      });
    }
    setTimeout(() => {
      degreeInputRef.current?.focus();
    }, 140);
  };

  const handleClearForm = (e) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    setDegree('');
    setCourseName('');
    setDuration('');
    setSeats('');
    setCourseDescription('');
    setBenefitGroupName('');
    setGroupDetailsText('');
    setGroupBenefitsText('');
    setPlacedGroupName('');
    setPlacedStudentsCount('');
    setTotalStudentsCount('');
    setPlacementRemarks('');
    setEligibilityCriteria('');
    setTotalCourseFee('');
    setFeeFrequency('Per Year');
    setVideoTitle('');
    setVideoUrlInput('');
    setVideoSrc('');
    setVideoDurationSec(0);
    resetVideoTracker();
    setEditingId(null);
    setActiveSubTab('description');
  };

  const handleAddCourseClick = (e) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }

    if (!degree || !courseName.trim() || !duration || !seats) {
      setStatusBanner('Select Degree / Program, Course Name, Duration, and Seats.');
      focusAddNewCourseBox();
      return;
    }

    if (videoSrc && videoDurationSec < MIN_VIDEO_SECONDS) {
      setStatusBanner(`Video clip must be at least ${MIN_VIDEO_SECONDS} seconds long.`);
      setActiveSubTab('video');
      return;
    }

    const cleanCourseTitle = courseName.trim();
    const feeVal = totalCourseFee
      ? String(totalCourseFee).replace(/[^\d]/g, '')
      : '56500';

    const matchedBenefit = groupBenefitsList.find(
      (b) => b.groupName.toLowerCase() === cleanCourseTitle.toLowerCase()
    );

    const clipPayload = videoSrc
      ? {
          title: videoTitle.trim() || `${cleanCourseTitle} Clip`,
          url: videoSrc,
          durationSec: videoDurationSec,
          minSeconds: MIN_VIDEO_SECONDS,
        }
      : null;

    if (editingId !== null) {
      const updated = coursesList.map((item) =>
        item.id === editingId
          ? {
              ...item,
              degree,
              courseName: cleanCourseTitle,
              duration,
              seats: Number(seats),
              courseDescription: courseDescription.trim() || item.courseDescription,
              groupDetails: groupDetailsText.trim() || item.groupDetails,
              courseBenefits:
                groupBenefitsText.trim() ||
                matchedBenefit?.benefits ||
                item.courseBenefits,
              eligibilityCriteria:
                eligibilityCriteria.trim() || item.eligibilityCriteria,
              totalCourseFee: feeVal,
              feeFrequency,
              videoClip: clipPayload ?? item.videoClip ?? null,
            }
          : item
      );
      updateCourses(updated);
      setStatusBanner(`Updated "${cleanCourseTitle}" — Add New Course box ready.`);
    } else {
      const newCourse = {
        id: Date.now(),
        degree,
        courseName: cleanCourseTitle,
        duration,
        seats: Number(seats),
        courseDescription:
          courseDescription.trim() ||
          `${cleanCourseTitle} program offered by the college.`,
        groupDetails:
          groupDetailsText.trim() || `${cleanCourseTitle} curriculum & labs.`,
        courseBenefits:
          groupBenefitsText.trim() ||
          matchedBenefit?.benefits ||
          'Strong career scope & placement opportunities.',
        eligibilityCriteria:
          eligibilityCriteria.trim() || 'As per university & admission norms.',
        totalCourseFee: feeVal,
        feeFrequency,
        videoClip: clipPayload,
      };

      updateCourses([...coursesList, newCourse]);
      setStatusBanner(`Added "${cleanCourseTitle}" — Add New Course box ready.`);
    }

    // Clear inputs and return directly to Add New Course box (never Dashboard)
    setDegree('');
    setCourseName('');
    setDuration('');
    setSeats('');
    setCourseDescription('');
    setBenefitGroupName('');
    setGroupDetailsText('');
    setGroupBenefitsText('');
    setPlacedGroupName('');
    setPlacedStudentsCount('');
    setTotalStudentsCount('');
    setPlacementRemarks('');
    setEligibilityCriteria('');
    setTotalCourseFee('');
    setFeeFrequency('Per Year');
    setVideoTitle('');
    setVideoUrlInput('');
    setVideoSrc('');
    setVideoDurationSec(0);
    resetVideoTracker();
    focusAddNewCourseBox();
  };

  const handleVideoFileSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const tempUrl = URL.createObjectURL(file);
    const probe = document.createElement('video');
    probe.preload = 'metadata';
    probe.src = tempUrl;

    probe.onloadedmetadata = () => {
      const sec = Math.floor(probe.duration || 0);
      if (sec < MIN_VIDEO_SECONDS) {
        URL.revokeObjectURL(tempUrl);
        setVideoSrc('');
        setVideoDurationSec(sec);
        setVideoError(
          `Video length is ${sec}s. Minimum ${MIN_VIDEO_SECONDS} seconds video clip is required to play.`
        );
      } else {
        setVideoSrc(tempUrl);
        setVideoTitle(file.name);
        setVideoUrlInput('');
        setVideoDurationSec(sec);
        resetVideoTracker();
      }
    };

    e.target.value = '';
  };

  const handleLoadVideoUrl = () => {
    const cleanUrl = videoUrlInput.trim();
    if (!cleanUrl) {
      setVideoError('Please enter a valid video clip URL or upload a video file.');
      return;
    }

    const probe = document.createElement('video');
    probe.preload = 'metadata';
    probe.src = cleanUrl;

    probe.onloadedmetadata = () => {
      const sec = Math.floor(probe.duration || 0);
      if (sec < MIN_VIDEO_SECONDS) {
        setVideoSrc('');
        setVideoDurationSec(sec);
        setVideoError(
          `Video length is ${sec}s. Minimum ${MIN_VIDEO_SECONDS} seconds video clip is required to play.`
        );
      } else {
        setVideoSrc(cleanUrl);
        setVideoTitle(videoTitle.trim() || 'Course Video Clip');
        setVideoDurationSec(sec);
        resetVideoTracker();
      }
    };

    probe.onerror = () => {
      setVideoSrc('');
      setVideoError(
        'Unable to load video clip. Please check the URL or upload MP4/WebM.'
      );
    };
  };

  const handleVideoTimeUpdate = () => {
    const player = videoPlayerRef.current;
    if (!player) return;

    const current = Math.floor(player.currentTime || 0);
    setWatchedSeconds((prev) => {
      const nextMax = Math.max(prev, current);
      if (nextMax >= MIN_VIDEO_SECONDS) {
        setIsMin30Completed(true);
      }
      return nextMax;
    });
  };

  const handleVideoPlayAttempt = (e) => {
    if (videoDurationSec > 0 && videoDurationSec < MIN_VIDEO_SECONDS) {
      e.preventDefault();
      e.currentTarget.pause();
      setVideoError(
        `This clip is ${videoDurationSec}s. Only clips of at least ${MIN_VIDEO_SECONDS} seconds can play.`
      );
    }
  };

  const handleAddGroupBenefit = (e) => {
    e.preventDefault();
    e.stopPropagation();
    const gName = (benefitGroupName || courseName || '').trim();
    if (!gName || !groupBenefitsText.trim()) {
      alert('Please enter Group Name and Benefits.');
      return;
    }

    const newEntry = {
      id: `gb-${Date.now()}`,
      groupName: gName,
      details:
        groupDetailsText.trim() ||
        courseDescription.trim() ||
        `${gName} academic & lab details.`,
      benefits: groupBenefitsText.trim(),
    };

    setGroupBenefitsList((prev) => [newEntry, ...prev]);
    setBenefitGroupName('');
    setGroupDetailsText('');
    setGroupBenefitsText('');
  };

  const handleDeleteGroupBenefit = (id) => {
    setGroupBenefitsList((prev) => prev.filter((item) => item.id !== id));
  };

  const handleAddOverallPlacement = (e) => {
    e.preventDefault();
    e.stopPropagation();
    const gName = (placedGroupName || courseName || '').trim();
    if (!gName || !placedStudentsCount.trim()) {
      alert('Please enter Group Name and Placed Students count.');
      return;
    }

    const newPlacementRow = {
      id: `op-${Date.now()}`,
      groupName: gName,
      placedCount: placedStudentsCount.trim(),
      totalBatch: totalStudentsCount.trim() || seats || '-',
      placementNote:
        placementRemarks.trim() || 'Placed in campus recruitment drive',
    };

    setOverallPlacements((prev) => [newPlacementRow, ...prev]);
    setPlacedGroupName('');
    setPlacedStudentsCount('');
    setTotalStudentsCount('');
    setPlacementRemarks('');
  };

  const handleDeleteOverallPlacement = (id) => {
    setOverallPlacements((prev) => prev.filter((item) => item.id !== id));
  };

  const handlePreviousClick = () => {
    if (typeof onPrevious === 'function') {
      onPrevious();
    } else if (typeof onBack === 'function') {
      onBack();
    }
  };

  const handleEditCourse = (item) => {
    setEditingId(item.id);
    setStatusBanner(`Editing "${item.courseName}"`);
    setDegree(item.degree || '');
    setCourseName(item.courseName || '');
    setDuration(item.duration || '');
    setSeats(String(item.seats ?? ''));
    setCourseDescription(item.courseDescription || '');
    setBenefitGroupName(item.courseName || '');
    setGroupDetailsText(item.groupDetails || '');
    setGroupBenefitsText(item.courseBenefits || '');
    setEligibilityCriteria(item.eligibilityCriteria || '');
    setTotalCourseFee(item.totalCourseFee || '');
    setFeeFrequency(item.feeFrequency || 'Per Year');
    if (item.videoClip) {
      setVideoTitle(item.videoClip.title || '');
      setVideoSrc(item.videoClip.url || '');
      setVideoDurationSec(item.videoClip.durationSec || 0);
      resetVideoTracker();
    }
    setActiveSubTab('description');
    addNewCourseBoxRef.current?.scrollIntoView({
      behavior: 'smooth',
      block: 'start',
    });
  };

  const handleDeleteCourse = (id) => {
    const filtered = coursesList.filter((item) => item.id !== id);
    updateCourses(filtered);
    if (editingId === id) {
      handleClearForm();
    }
    if (viewingCourse?.id === id) {
      setViewingCourse(null);
    }
  };

  const formatFeeDisplay = (item) => {
    const numericFee = Number(
      String(item.totalCourseFee || '').replace(/[^\d]/g, '')
    );
    const formatted = numericFee
      ? `₹${numericFee.toLocaleString('en-IN')}`
      : '₹56,500';
    const freqLabel = item.feeFrequency === 'Per Semester' ? 'Semester' : 'Year';
    return `${formatted} / ${freqLabel}`;
  };

  const progressPct = Math.min(
    100,
    Math.round((watchedSeconds / MIN_VIDEO_SECONDS) * 100)
  );

  return (
    <div className="co-container">
      {/* Section Header */}
      <div className="co-section-intro">
        <div className="co-section-icon">🎓</div>
        <div>
          <h2 className="co-section-title">Courses Offered</h2>
          <p className="co-section-sub">
            Add all the programs and courses offered by this college.
          </p>
        </div>
      </div>

      {/* Add New Course Box (div instead of nested form so parent form never triggers dashboard) */}
      <div ref={addNewCourseBoxRef} className="co-add-card">
        <div className="co-add-card-head-row">
          <div className="co-add-card-head">
            <span className="co-plus-badge">+</span>
            <h3 className="co-add-card-title">
              {editingId !== null ? 'Edit Course' : 'Add New Course'}
            </h3>
          </div>

          {statusBanner && (
            <span className="co-added-toast">{statusBanner}</span>
          )}
        </div>

        {/* 4-Column Top Row */}
        <div className="co-top-grid-4">
          <div className="co-field">
            <label className="co-label">
              Degree / Program <span className="co-req">*</span>
            </label>
            <select
              ref={degreeInputRef}
              value={degree}
              onChange={(e) => setDegree(e.target.value)}
              className="co-select"
            >
              <option value="">Select Degree</option>
              <option value="B.E">B.E</option>
              <option value="B.Tech">B.Tech</option>
              <option value="MBA">MBA</option>
              <option value="MCA">MCA</option>
              <option value="B.Sc">B.Sc</option>
            </select>
          </div>

          <div className="co-field">
            <label className="co-label">
              Course Name <span className="co-req">*</span>
            </label>
            <input
              type="text"
              value={courseName}
              onChange={(e) => setCourseName(e.target.value)}
              placeholder="e.g. Computer Science and Engineering"
              className="co-input"
            />
          </div>

          <div className="co-field">
            <label className="co-label">
              Duration <span className="co-req">*</span>
            </label>
            <select
              value={duration}
              onChange={(e) => setDuration(e.target.value)}
              className="co-select"
            >
              <option value="">Select Duration</option>
              <option value="2 Years">2 Years</option>
              <option value="3 Years">3 Years</option>
              <option value="4 Years">4 Years</option>
            </select>
          </div>

          <div className="co-field">
            <label className="co-label">
              Seats <span className="co-req">*</span>
            </label>
            <select
              value={seats}
              onChange={(e) => setSeats(e.target.value)}
              className="co-select"
            >
              <option value="">Select Seats</option>
              <option value="30">30</option>
              <option value="60">60</option>
              <option value="120">120</option>
              <option value="180">180</option>
            </select>
          </div>
        </div>

        {/* Sub-Tabs Row */}
        <div className="co-subtabs-bar">
          <button
            type="button"
            onClick={() => setActiveSubTab('description')}
            className={`co-subtab-btn ${activeSubTab === 'description' ? 'active' : ''}`}
          >
            <span>📄</span>
            <span>Course Description</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSubTab('benefits')}
            className={`co-subtab-btn ${activeSubTab === 'benefits' ? 'active' : ''}`}
          >
            <span>✨</span>
            <span>Course Benefits</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSubTab('placements')}
            className={`co-subtab-btn ${activeSubTab === 'placements' ? 'active' : ''}`}
          >
            <span>📊</span>
            <span>Group Placement Details</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSubTab('eligibility')}
            className={`co-subtab-btn ${activeSubTab === 'eligibility' ? 'active' : ''}`}
          >
            <span>🎓</span>
            <span>Eligibility Criteria</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSubTab('fees')}
            className={`co-subtab-btn ${activeSubTab === 'fees' ? 'active' : ''}`}
          >
            <span>💰</span>
            <span>Fees Structure</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSubTab('video')}
            className={`co-subtab-btn ${activeSubTab === 'video' ? 'active' : ''}`}
          >
            <span>🎬</span>
            <span>Video Clip</span>
          </button>
        </div>

        {/* 1. COURSE DESCRIPTION */}
        {activeSubTab === 'description' && (
          <div className="co-subpanel">
            <div className="co-subpanel-head">
              <span className="co-subpanel-icon">📄</span>
              <div>
                <h4 className="co-subpanel-title">Course Description</h4>
                <p className="co-subpanel-sub">
                  Add syllabus overview, lab facilities, and curriculum details.
                </p>
              </div>
            </div>

            <div className="co-field">
              <label className="co-label">
                Course Description <span className="co-req">*</span>
              </label>
              <textarea
                rows={3}
                value={courseDescription}
                onChange={(e) => setCourseDescription(e.target.value)}
                placeholder="Enter course overview, lab facilities, and curriculum details..."
                className="co-textarea"
              />
            </div>

            <div className="co-subpanel-actions">
              <button
                type="button"
                onClick={handleClearForm}
                className="co-clear-btn"
              >
                Clear
              </button>
              <button
                type="button"
                onClick={handleAddCourseClick}
                className="co-submit-course-btn"
              >
                <span>{editingId !== null ? '✓ Update Course' : '+ Add Course'}</span>
              </button>
            </div>
          </div>
        )}

        {/* 2. COURSE BENEFITS & GROUP DETAILS */}
        {activeSubTab === 'benefits' && (
          <div className="co-subpanel">
            <div className="co-subpanel-head">
              <span className="co-subpanel-icon">✨</span>
              <div>
                <h4 className="co-subpanel-title">Course Benefits &amp; Group Details</h4>
                <p className="co-subpanel-sub">
                  Add group details and benefits of studying each group (e.g. AIDS, CSE, IT).
                </p>
              </div>
            </div>

            <div className="co-box-form-grid">
              <div className="co-field">
                <label className="co-label">Group Name *</label>
                <input
                  type="text"
                  value={benefitGroupName}
                  onChange={(e) => setBenefitGroupName(e.target.value)}
                  placeholder="e.g. AI & Data Science (AIDS)"
                  className="co-input"
                />
              </div>

              <div className="co-field">
                <label className="co-label">Group Details *</label>
                <input
                  type="text"
                  value={groupDetailsText}
                  onChange={(e) => setGroupDetailsText(e.target.value)}
                  placeholder="e.g. Curriculum, labs & subjects covered in this group"
                  className="co-input"
                />
              </div>
            </div>

            <div className="co-field co-mt-10">
              <label className="co-label">Benefits of Studying This Group *</label>
              <textarea
                rows={2}
                value={groupBenefitsText}
                onChange={(e) => setGroupBenefitsText(e.target.value)}
                placeholder="e.g. AIDS padicha AI/ML, Data Science roles & career scope..."
                className="co-textarea"
              />
            </div>

            <div className="co-box-add-action">
              <button
                type="button"
                onClick={handleAddGroupBenefit}
                className="co-submit-course-btn"
              >
                + Add Group Benefits
              </button>
            </div>

            <div className="co-benefit-cards-grid">
              {groupBenefitsList.map((item) => (
                <div key={item.id} className="co-benefit-card">
                  <div className="co-benefit-card-top">
                    <strong className="co-benefit-group-title">{item.groupName}</strong>
                    <button
                      type="button"
                      onClick={() => handleDeleteGroupBenefit(item.id)}
                      className="co-mini-del-btn"
                      title="Delete"
                    >
                      ✕
                    </button>
                  </div>
                  <p className="co-benefit-details-txt">
                    <strong>Details:</strong> {item.details}
                  </p>
                  <p className="co-benefit-main-txt">
                    <strong>Benefits:</strong> {item.benefits}
                  </p>
                </div>
              ))}
            </div>

            <div className="co-subpanel-actions">
              <button
                type="button"
                onClick={handleClearForm}
                className="co-clear-btn"
              >
                Clear
              </button>
              <button
                type="button"
                onClick={handleAddCourseClick}
                className="co-submit-course-btn"
              >
                <span>{editingId !== null ? '✓ Update Course' : '+ Add Course'}</span>
              </button>
            </div>
          </div>
        )}

        {/* 3. OVERALL COLLEGE GROUP PLACEMENT DETAILS */}
        {activeSubTab === 'placements' && (
          <div className="co-subpanel">
            <div className="co-subpanel-head">
              <span className="co-subpanel-icon">📊</span>
              <div>
                <h4 className="co-subpanel-title">
                  Overall College — Group Wise Placed Students
                </h4>
                <p className="co-subpanel-sub">
                  Add which groups got placed in the college and how many students were placed.
                </p>
              </div>
            </div>

            <div className="co-placement-form-grid">
              <div className="co-field">
                <label className="co-label">Group Name *</label>
                <input
                  type="text"
                  value={placedGroupName}
                  onChange={(e) => setPlacedGroupName(e.target.value)}
                  placeholder="e.g. AI & Data Science (AIDS)"
                  className="co-input"
                />
              </div>

              <div className="co-field">
                <label className="co-label">Placed Students *</label>
                <input
                  type="text"
                  value={placedStudentsCount}
                  onChange={(e) => setPlacedStudentsCount(e.target.value)}
                  placeholder="e.g. 56"
                  className="co-input"
                />
              </div>

              <div className="co-field">
                <label className="co-label">Total Batch</label>
                <input
                  type="text"
                  value={totalStudentsCount}
                  onChange={(e) => setTotalStudentsCount(e.target.value)}
                  placeholder="e.g. 60"
                  className="co-input"
                />
              </div>

              <div className="co-field">
                <label className="co-label">Placement Details</label>
                <input
                  type="text"
                  value={placementRemarks}
                  onChange={(e) => setPlacementRemarks(e.target.value)}
                  placeholder="e.g. Placed in Zoho, TCS, Infosys"
                  className="co-input"
                />
              </div>
            </div>

            <div className="co-box-add-action">
              <button
                type="button"
                onClick={handleAddOverallPlacement}
                className="co-submit-course-btn"
              >
                + Add Placed Group
              </button>
            </div>

            <div className="co-table-scroll co-mt-12">
              <table className="co-inner-data-table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Group</th>
                    <th>Placed Students</th>
                    <th>Total Batch</th>
                    <th>Placement Details</th>
                    <th className="co-th-right">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {overallPlacements.map((row, idx) => (
                    <tr key={row.id}>
                      <td>{idx + 1}</td>
                      <td className="co-td-bold">{row.groupName}</td>
                      <td>
                        <span className="co-placed-badge">{row.placedCount} Placed</span>
                      </td>
                      <td>{row.totalBatch}</td>
                      <td>{row.placementNote}</td>
                      <td className="co-td-right">
                        <button
                          type="button"
                          onClick={() => handleDeleteOverallPlacement(row.id)}
                          className="co-mini-del-btn"
                          title="Delete"
                        >
                          ✕
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="co-subpanel-actions">
              <button
                type="button"
                onClick={handleClearForm}
                className="co-clear-btn"
              >
                Clear
              </button>
              <button
                type="button"
                onClick={handleAddCourseClick}
                className="co-submit-course-btn"
              >
                <span>{editingId !== null ? '✓ Update Course' : '+ Add Course'}</span>
              </button>
            </div>
          </div>
        )}

        {/* 4. ELIGIBILITY CRITERIA */}
        {activeSubTab === 'eligibility' && (
          <div className="co-subpanel">
            <div className="co-subpanel-head">
              <span className="co-subpanel-icon">🎓</span>
              <div>
                <h4 className="co-subpanel-title">Eligibility Criteria</h4>
                <p className="co-subpanel-sub">
                  Specify academic qualification and entrance criteria.
                </p>
              </div>
            </div>

            <div className="co-field">
              <label className="co-label">Eligibility Requirements</label>
              <textarea
                rows={3}
                value={eligibilityCriteria}
                onChange={(e) => setEligibilityCriteria(e.target.value)}
                placeholder="e.g. 10+2 with PCM / minimum marks / entrance exam..."
                className="co-textarea"
              />
            </div>

            <div className="co-subpanel-actions">
              <button
                type="button"
                onClick={handleClearForm}
                className="co-clear-btn"
              >
                Clear
              </button>
              <button
                type="button"
                onClick={handleAddCourseClick}
                className="co-submit-course-btn"
              >
                <span>{editingId !== null ? '✓ Update Course' : '+ Add Course'}</span>
              </button>
            </div>
          </div>
        )}

        {/* 5. FEES STRUCTURE */}
        {activeSubTab === 'fees' && (
          <div className="co-subpanel">
            <div className="co-subpanel-head">
              <span className="co-subpanel-icon">💰</span>
              <div>
                <h4 className="co-subpanel-title">Fees Structure</h4>
                <p className="co-subpanel-sub">
                  Enter the overall course fee for this course.
                </p>
              </div>
            </div>

            <div className="co-fees-grid">
              <div className="co-field">
                <label className="co-label">
                  Total Course Fee <span className="co-req">*</span>
                </label>
                <div className="co-rupee-input-wrap">
                  <span className="co-rupee-prefix">₹</span>
                  <input
                    type="text"
                    value={totalCourseFee}
                    onChange={(e) => setTotalCourseFee(e.target.value)}
                    placeholder="e.g. 2,00,000"
                    className="co-input co-rupee-input"
                  />
                </div>
              </div>

              <div className="co-field">
                <label className="co-label">
                  Fee Frequency <span className="co-req">*</span>
                </label>
                <select
                  value={feeFrequency}
                  onChange={(e) => setFeeFrequency(e.target.value)}
                  className="co-select"
                >
                  <option value="Per Year">Per Year</option>
                  <option value="Per Semester">Per Semester</option>
                </select>
              </div>

              <div className="co-fee-note-box">
                <span className="co-note-info-icon">i</span>
                <p className="co-note-text">
                  <strong>Note:</strong> Enter the total fee for the entire course or
                  select a fee frequency (Per Year / Per Semester).
                </p>
              </div>
            </div>

            <div className="co-subpanel-actions">
              <button
                type="button"
                onClick={handleClearForm}
                className="co-clear-btn"
              >
                Clear
              </button>
              <button
                type="button"
                onClick={handleAddCourseClick}
                className="co-submit-course-btn"
              >
                <span>{editingId !== null ? '✓ Update Course' : '+ Add Course'}</span>
              </button>
            </div>
          </div>
        )}

        {/* 6. VIDEO CLIP BOX (Minimum 30 Seconds Playback Rule) */}
        {activeSubTab === 'video' && (
          <div className="co-subpanel">
            <div className="co-subpanel-head">
              <span className="co-subpanel-icon">🎬</span>
              <div>
                <h4 className="co-subpanel-title">Course Video Clip (Min 30s)</h4>
                <p className="co-subpanel-sub">
                  Upload or link a video clip. Clip must be at least 30 seconds to play.
                </p>
              </div>
            </div>

            <div className="co-video-form-grid">
              <div className="co-field">
                <label className="co-label">Video Clip Title</label>
                <input
                  type="text"
                  value={videoTitle}
                  onChange={(e) => setVideoTitle(e.target.value)}
                  placeholder="e.g. Lab Tour & Student Experience"
                  className="co-input"
                />
              </div>

              <div className="co-field">
                <label className="co-label">Video Clip URL (MP4 / WebM)</label>
                <div className="co-video-url-row">
                  <input
                    type="text"
                    value={videoUrlInput}
                    onChange={(e) => setVideoUrlInput(e.target.value)}
                    placeholder="https://example.com/course-clip.mp4"
                    className="co-input"
                  />
                  <button
                    type="button"
                    onClick={handleLoadVideoUrl}
                    className="co-video-load-btn"
                  >
                    Load Clip
                  </button>
                </div>
              </div>
            </div>

            <div className="co-video-upload-box">
              <p className="co-video-upload-title">
                Upload Video File (MP4, WebM, MOV • Minimum 30 seconds required)
              </p>
              <button
                type="button"
                onClick={() => videoFileRef.current?.click()}
                className="co-video-browse-btn"
              >
                ↑ Choose Video Clip
              </button>
              <input
                ref={videoFileRef}
                type="file"
                accept="video/mp4,video/webm,video/quicktime"
                onChange={handleVideoFileSelect}
                hidden
              />
            </div>

            {videoError && (
              <div className="co-video-error-box">
                <span>⚠️</span>
                <span>{videoError}</span>
              </div>
            )}

            {videoSrc && videoDurationSec >= MIN_VIDEO_SECONDS && (
              <div className="co-video-player-card">
                <div className="co-video-player-top">
                  <strong>{videoTitle || 'Course Video Clip'}</strong>
                  <span className="co-video-dur-badge">
                    Duration: {videoDurationSec}s (Min {MIN_VIDEO_SECONDS}s)
                  </span>
                </div>

                <video
                  ref={videoPlayerRef}
                  src={videoSrc}
                  controls
                  onPlay={handleVideoPlayAttempt}
                  onTimeUpdate={handleVideoTimeUpdate}
                  className="co-video-element"
                />

                <div className="co-video-tracker-bar">
                  <div className="co-video-tracker-labels">
                    <span>
                      Minimum 30s Play Progress:{' '}
                      <strong>
                        {Math.min(watchedSeconds, MIN_VIDEO_SECONDS)}s /{' '}
                        {MIN_VIDEO_SECONDS}s
                      </strong>
                    </span>
                    <span
                      className={`co-min30-status ${
                        isMin30Completed ? 'done' : 'pending'
                      }`}
                    >
                      {isMin30Completed
                        ? '✓ 30s Minimum Played'
                        : `Play ${Math.max(
                            0,
                            MIN_VIDEO_SECONDS - watchedSeconds
                          )}s more for 30s mark`}
                    </span>
                  </div>
                  <div className="co-progress-track">
                    <div
                      className="co-progress-fill"
                      style={{ width: `${progressPct}%` }}
                    />
                  </div>
                </div>
              </div>
            )}

            <div className="co-subpanel-actions">
              <button
                type="button"
                onClick={handleClearForm}
                className="co-clear-btn"
              >
                Clear
              </button>
              <button
                type="button"
                onClick={handleAddCourseClick}
                className="co-submit-course-btn"
              >
                <span>{editingId !== null ? '✓ Update Course' : '+ Add Course'}</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Added Courses Table Card */}
      <div className="co-table-card">
        <div className="co-table-header">
          <span className="co-table-icon">📘</span>
          <h3 className="co-table-title">Added Courses ({coursesList.length})</h3>
        </div>

        <div className="co-table-scroll">
          <table className="co-table">
            <thead>
              <tr>
                <th className="co-th-num">#</th>
                <th>Degree / Program</th>
                <th>Course Name</th>
                <th>Duration</th>
                <th>Seats</th>
                <th>Eligibility</th>
                <th>Course Fee</th>
                <th className="co-th-actions">Actions</th>
              </tr>
            </thead>
            <tbody>
              {coursesList.map((item, idx) => (
                <tr key={item.id} className="co-tr">
                  <td className="co-td co-td-num">{idx + 1}</td>
                  <td className="co-td co-td-degree">{item.degree}</td>
                  <td className="co-td co-td-name">{item.courseName}</td>
                  <td className="co-td co-td-muted">{item.duration}</td>
                  <td className="co-td co-td-seats">{item.seats}</td>
                  <td className="co-td">
                    <button
                      type="button"
                      onClick={() => setViewingCourse(item)}
                      className="co-eligibility-view-btn"
                    >
                      <span>🎓</span>
                      <span>View</span>
                    </button>
                  </td>
                  <td className="co-td co-td-fee">{formatFeeDisplay(item)}</td>
                  <td className="co-td co-td-actions">
                    <button
                      type="button"
                      onClick={() => setViewingCourse(item)}
                      title="View Course Details"
                      aria-label={`View ${item.courseName}`}
                      className="co-icon-btn view"
                    >
                      <svg
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                        <circle cx="12" cy="12" r="3" />
                      </svg>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleEditCourse(item)}
                      title="Edit Course"
                      aria-label={`Edit ${item.courseName}`}
                      className="co-icon-btn edit"
                    >
                      <svg
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                        <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                      </svg>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDeleteCourse(item.id)}
                      title="Delete Course"
                      aria-label={`Delete ${item.courseName}`}
                      className="co-icon-btn delete"
                    >
                      <svg
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <polyline points="3 6 5 6 21 6" />
                        <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                      </svg>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Bottom Navigation Bar */}
      <div className="co-footer-nav">
        <button
          type="button"
          onClick={() => (onBack ? onBack() : null)}
          className="co-btn-back"
        >
          <span>← Back</span>
        </button>

        <div className="co-footer-right">
          <button
            type="button"
            onClick={handlePreviousClick}
            className="co-btn-previous"
          >
            <span>← Previous</span>
          </button>

          <button
            type="button"
            onClick={() => (onNext ? onNext() : null)}
            className="co-btn-next"
          >
            <span>Next</span>
            <span>→</span>
          </button>
        </div>
      </div>

      {/* Course Details Modal */}
      {viewingCourse && (
        <div className="co-modal-backdrop" onClick={() => setViewingCourse(null)}>
          <div className="co-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="co-modal-header">
              <h4 className="co-modal-title">
                {viewingCourse.degree} — {viewingCourse.courseName}
              </h4>
              <button
                type="button"
                onClick={() => setViewingCourse(null)}
                className="co-modal-close"
              >
                ✕
              </button>
            </div>

            <div className="co-modal-body">
              <p className="co-modal-line">
                <strong>Duration:</strong> {viewingCourse.duration} •{' '}
                <strong>Seats:</strong> {viewingCourse.seats}
              </p>
              <p className="co-modal-line">
                <strong>Course Fee:</strong> {formatFeeDisplay(viewingCourse)}
              </p>
              <p className="co-modal-line">
                <strong>Group Details:</strong>{' '}
                {viewingCourse.groupDetails || 'N/A'}
              </p>
              <p className="co-modal-line">
                <strong>Course Benefits:</strong>{' '}
                {viewingCourse.courseBenefits || 'N/A'}
              </p>
              <p className="co-modal-line">
                <strong>Eligibility Criteria:</strong>{' '}
                {viewingCourse.eligibilityCriteria || 'As per university norms.'}
              </p>
              <p className="co-modal-line">
                <strong>Course Description:</strong>{' '}
                {viewingCourse.courseDescription || 'Core academic curriculum.'}
              </p>
              {viewingCourse.videoClip && (
                <p className="co-modal-line">
                  <strong>Video Clip:</strong> {viewingCourse.videoClip.title} (
                  {viewingCourse.videoClip.durationSec}s)
                </p>
              )}
            </div>

            <div className="co-modal-footer">
              <button
                type="button"
                onClick={() => setViewingCourse(null)}
                className="co-submit-course-btn"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}