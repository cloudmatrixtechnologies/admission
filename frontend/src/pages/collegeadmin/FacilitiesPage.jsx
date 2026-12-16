import React, { useState, useRef } from 'react';
import './FacilitiesPage.css';

const MAX_EVENT_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB

const CAMPUS_FACILITY_CARDS = [
  { key: 'hostel', title: 'Hostel', sub: '(Boys & Girls)', icon: '🛏️' },
  { key: 'cafeteria', title: 'Cafeteria', sub: '(Food Court)', icon: '🍴' },
  { key: 'library', title: 'Library', sub: '(Digital & Physical)', icon: '📚' },
  { key: 'transport', title: 'Transport', sub: '(Bus Facility)', icon: '🚌' },
  { key: 'wifi', title: 'Wi-Fi Campus', sub: '(High Speed)', icon: '📶' },
  { key: 'laboratories', title: 'Laboratories', sub: '(Department Labs)', icon: '⚗️' },
  { key: 'computerCenter', title: 'Computer Center', sub: '(IT Infrastructure)', icon: '🖥️' },
  { key: 'medicalFacility', title: 'Medical Facility', sub: '(First Aid / Clinic)', icon: '➕' },
  { key: 'auditorium', title: 'Auditorium', sub: '(Events & Seminars)', icon: '🏛️' },
  { key: 'seminarHall', title: 'Seminar Hall', sub: '(Workshops)', icon: '💬' },
  { key: 'conferenceHall', title: 'Conference Hall', sub: '(Meetings)', icon: '👥' },
  { key: 'other', title: 'Other', sub: '(Specify)', icon: '•••' },
];

const INITIAL_ACHIEVEMENTS = [
  {
    id: 1,
    event: 'Anna University Sports Meet',
    achievement: 'Gold Medal - Athletics (100m)',
    level: 'University',
    year: '2025',
    eventImage: null,
  },
  {
    id: 2,
    event: 'Tamil Nadu Inter-College Football',
    achievement: 'Runner Up - Football',
    level: 'State',
    year: '2024',
    eventImage: null,
  },
];

const INITIAL_ACHIEVER_PHOTOS = [
  {
    id: 'ach-1',
    url: 'https://images.unsplash.com/photo-1526676037777-05a232554f77?auto=format&fit=crop&w=400&q=70',
    caption: 'Athletics Gold Medalist',
  },
  {
    id: 'ach-2',
    url: 'https://images.unsplash.com/photo-1517649763962-0c623066013b?auto=format&fit=crop&w=400&q=70',
    caption: 'Championship Trophy Winners',
  },
  {
    id: 'ach-3',
    url: 'https://images.unsplash.com/photo-1541252260730-0412e8e2108e?auto=format&fit=crop&w=400&q=70',
    caption: 'State Track Runner',
  },
  {
    id: 'ach-4',
    url: 'https://images.unsplash.com/photo-1579952363873-27f3bade9f55?auto=format&fit=crop&w=400&q=70',
    caption: 'Team Finalists',
  },
];

export default function FacilitiesPage({
  facilitiesData,
  onFacilitiesChange,
  onSave,
  onBack,
  onNext,
}) {
  const [campusFacilities, setCampusFacilities] = useState({
    hostel: true,
    cafeteria: true,
    library: true,
    transport: true,
    wifi: true,
    laboratories: true,
    computerCenter: true,
    medicalFacility: false,
    auditorium: false,
    seminarHall: false,
    conferenceHall: false,
    other: false,
    ...(facilitiesData?.campusFacilities || {}),
  });

  const [facilitiesDescription, setFacilitiesDescription] = useState(
    facilitiesData?.facilitiesDescription || ''
  );

  const [highlights, setHighlights] = useState({
    greenCampus: true,
    security24x7: true,
    cctvSurveillance: true,
    disabledFriendly: false,
    ...(facilitiesData?.highlights || {}),
  });

  const [activeSportsTab, setActiveSportsTab] = useState('overview'); // 'overview' | 'facilities' | 'achievements' | 'achievers'
  const [sportsDescription, setSportsDescription] = useState(
    facilitiesData?.sportsDescription || ''
  );
  const [sportsOfferedCount, setSportsOfferedCount] = useState(
    facilitiesData?.sportsOfferedCount || ''
  );
  const [sportsCoach, setSportsCoach] = useState(
    facilitiesData?.sportsCoach || ''
  );

  const [quickStats] = useState({
    sportsOffered: facilitiesData?.quickStats?.sportsOffered || '12',
    studentAthletes: facilitiesData?.quickStats?.studentAthletes || '350+',
    awardsWon: facilitiesData?.quickStats?.awardsWon || '28+',
    stateNationalReps: facilitiesData?.quickStats?.stateNationalReps || '5',
  });

  const [achievements, setAchievements] = useState(
    facilitiesData?.achievements || INITIAL_ACHIEVEMENTS
  );
  const [showAchievementModal, setShowAchievementModal] = useState(false);
  const [editingAchId, setEditingAchId] = useState(null);
  const [achForm, setAchForm] = useState({
    event: '',
    achievement: '',
    level: 'University',
    year: '2025',
    eventImage: null,
  });
  const [achImageError, setAchImageError] = useState('');
  const [previewEventPhoto, setPreviewEventPhoto] = useState(null);
  const achFileInputRef = useRef(null);

  const [achieverPhotos, setAchieverPhotos] = useState(
    facilitiesData?.achieverPhotos || INITIAL_ACHIEVER_PHOTOS
  );

  const buildPayload = (overrides = {}) => ({
    campusFacilities,
    facilitiesDescription,
    highlights,
    sportsDescription,
    sportsOfferedCount,
    sportsCoach,
    quickStats,
    achievements,
    achieverPhotos,
    ...overrides,
  });

  const syncFacilitiesState = (overrides = {}) => {
    if (typeof onFacilitiesChange === 'function') {
      onFacilitiesChange(buildPayload(overrides));
    }
  };

  const toggleCampusFacility = (key) => {
    const next = { ...campusFacilities, [key]: !campusFacilities[key] };
    setCampusFacilities(next);
    syncFacilitiesState({ campusFacilities: next });
  };

  const toggleHighlight = (key) => {
    const next = { ...highlights, [key]: !highlights[key] };
    setHighlights(next);
    syncFacilitiesState({ highlights: next });
  };

  const openAddAchievement = () => {
    setEditingAchId(null);
    setAchImageError('');
    setAchForm({
      event: '',
      achievement: '',
      level: 'University',
      year: '2025',
      eventImage: null,
    });
    setShowAchievementModal(true);
  };

  const handleEditAchievement = (item) => {
    setEditingAchId(item.id);
    setAchImageError('');
    setAchForm({
      event: item.event || '',
      achievement: item.achievement || '',
      level: item.level || 'University',
      year: item.year || '2025',
      eventImage: item.eventImage || null,
    });
    setShowAchievementModal(true);
  };

  const handleAchievementImageChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const validTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (!validTypes.includes(file.type)) {
      setAchImageError('Only JPG, PNG, or WebP images are allowed.');
      e.target.value = '';
      return;
    }

    if (file.size > MAX_EVENT_IMAGE_BYTES) {
      const sizeMb = (file.size / (1024 * 1024)).toFixed(2);
      setAchImageError(
        `Image size is ${sizeMb} MB. Please upload an image within 5 MB.`
      );
      e.target.value = '';
      return;
    }

    setAchImageError('');
    setAchForm((prev) => ({
      ...prev,
      eventImage: {
        url: URL.createObjectURL(file),
        name: file.name,
        sizeMb: `${(file.size / (1024 * 1024)).toFixed(2)} MB`,
      },
    }));
    e.target.value = '';
  };

  const handleSaveAchievement = (e) => {
    e.preventDefault();
    if (!achForm.event.trim() || !achForm.achievement.trim()) return;
    if (achImageError) return;

    const record = {
      id: editingAchId ?? Date.now(),
      event: achForm.event.trim(),
      achievement: achForm.achievement.trim(),
      level: achForm.level.trim() || 'University',
      year: achForm.year.trim() || '2025',
      eventImage: achForm.eventImage || null,
    };

    const nextList =
      editingAchId !== null
        ? achievements.map((a) => (a.id === editingAchId ? record : a))
        : [record, ...achievements];

    setAchievements(nextList);
    syncFacilitiesState({ achievements: nextList });
    setShowAchievementModal(false);
    setEditingAchId(null);
    setAchImageError('');
  };

  const handleDeleteAchievement = (id) => {
    const nextList = achievements.filter((a) => a.id !== id);
    setAchievements(nextList);
    syncFacilitiesState({ achievements: nextList });
  };

  const handleFilesUpload = (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;

    const addedPhotos = files.map((file, idx) => ({
      id: `ach-${Date.now()}-${idx}`,
      url: URL.createObjectURL(file),
      caption: file.name,
    }));

    const nextPhotos = [...achieverPhotos, ...addedPhotos];
    setAchieverPhotos(nextPhotos);
    syncFacilitiesState({ achieverPhotos: nextPhotos });
    e.target.value = '';
  };

  const handleRemovePhoto = (id) => {
    const nextPhotos = achieverPhotos.filter((p) => p.id !== id);
    setAchieverPhotos(nextPhotos);
    syncFacilitiesState({ achieverPhotos: nextPhotos });
  };

  const handleSaveClick = () => {
    const payload = buildPayload();
    syncFacilitiesState(payload);
    if (typeof onSave === 'function') {
      onSave(payload);
    } else {
      alert('Facilities & Sports details saved!');
    }
  };

  const handleNextClick = () => {
    syncFacilitiesState();
    if (typeof onNext === 'function') {
      onNext();
    }
  };

  return (
    <div className="fac-container">
      {/* Section Header */}
      <div className="fac-section-intro">
        <div className="fac-section-icon">🏫</div>
        <div>
          <h2 className="fac-section-title">Facilities</h2>
          <p className="fac-section-sub">
            Add campus facilities, student amenities and sports details.
          </p>
        </div>
      </div>

      {/* Top Row: Campus Facilities (Left) | Facility Details (Right) */}
      <div className="fac-top-grid">
        {/* Campus Facilities */}
        <section className="fac-card">
          <h3 className="fac-card-heading">
            <span className="fac-heading-icon">🎛️</span>
            <span>Campus Facilities</span>
          </h3>

          <div className="fac-campus-grid">
            {CAMPUS_FACILITY_CARDS.map((item) => {
              const checked = Boolean(campusFacilities[item.key]);
              return (
                <div
                  key={item.key}
                  role="button"
                  tabIndex={0}
                  onClick={() => toggleCampusFacility(item.key)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      toggleCampusFacility(item.key);
                    }
                  }}
                  className={`fac-item-box ${checked ? 'checked' : ''}`}
                >
                  <div className="fac-item-left">
                    <span className="fac-item-icon">{item.icon}</span>
                    <div className="fac-item-text">
                      <span className="fac-item-title">{item.title}</span>
                      <span className="fac-item-sub">{item.sub}</span>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => {}}
                    className="fac-item-checkbox"
                    aria-label={item.title}
                  />
                </div>
              );
            })}
          </div>
        </section>

        {/* Facility Details */}
        <section className="fac-card">
          <h3 className="fac-card-heading">
            <span className="fac-heading-icon">ℹ️</span>
            <span>Facility Details</span>
          </h3>

          <div className="fac-field">
            <label className="fac-label">
              Facilities Description <span className="fac-req">*</span>
            </label>
            <textarea
              rows={4}
              maxLength={500}
              value={facilitiesDescription}
              onChange={(e) => setFacilitiesDescription(e.target.value)}
              placeholder="Describe the campus facilities, infrastructure and amenities..."
              className="fac-textarea"
            />
            <span className="fac-char-count">
              {facilitiesDescription.length} / 500
            </span>
          </div>

          <div className="fac-highlights-block">
            <p className="fac-highlights-title">Additional Highlights</p>
            <div className="fac-highlights-grid">
              <label className="fac-check-row">
                <input
                  type="checkbox"
                  checked={Boolean(highlights.greenCampus)}
                  onChange={() => toggleHighlight('greenCampus')}
                />
                <span>Green Campus</span>
              </label>

              <label className="fac-check-row">
                <input
                  type="checkbox"
                  checked={Boolean(highlights.security24x7)}
                  onChange={() => toggleHighlight('security24x7')}
                />
                <span>24x7 Security</span>
              </label>

              <label className="fac-check-row">
                <input
                  type="checkbox"
                  checked={Boolean(highlights.cctvSurveillance)}
                  onChange={() => toggleHighlight('cctvSurveillance')}
                />
                <span>CCTV Surveillance</span>
              </label>

              <label className="fac-check-row">
                <input
                  type="checkbox"
                  checked={Boolean(highlights.disabledFriendly)}
                  onChange={() => toggleHighlight('disabledFriendly')}
                />
                <span>Disabled Friendly</span>
              </label>
            </div>
          </div>
        </section>
      </div>

      {/* Sports & Achievements Card */}
      <section className="fac-sports-main-card">
        <div className="fac-sports-header-row">
          <span className="fac-trophy-icon">🏆</span>
          <h3 className="fac-sports-main-title">Sports &amp; Achievements</h3>
        </div>

        {/* 4 Sub-Tabs */}
        <div className="fac-sports-tabs">
          <button
            type="button"
            onClick={() => setActiveSportsTab('overview')}
            className={`fac-sports-tab ${activeSportsTab === 'overview' ? 'active' : ''}`}
          >
            <span>📊</span>
            <span>Overview</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSportsTab('facilities')}
            className={`fac-sports-tab ${activeSportsTab === 'facilities' ? 'active' : ''}`}
          >
            <span>🏟️</span>
            <span>Sports Facilities</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSportsTab('achievements')}
            className={`fac-sports-tab ${activeSportsTab === 'achievements' ? 'active' : ''}`}
          >
            <span>🏅</span>
            <span>Sports Achievements</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSportsTab('achievers')}
            className={`fac-sports-tab ${activeSportsTab === 'achievers' ? 'active' : ''}`}
          >
            <span>👥</span>
            <span>Student Achievers</span>
          </button>
        </div>

        {/* Top Inner Row: Sports Overview (Left) | Quick Info (Right) */}
        <div className="fac-sports-two-col">
          <div className="fac-inner-box">
            <h4 className="fac-inner-heading">
              <span>📈</span>
              <span>Sports Overview</span>
            </h4>

            <div className="fac-field">
              <label className="fac-label">
                Sports Description <span className="fac-req">*</span>
              </label>
              <textarea
                rows={2}
                maxLength={500}
                value={sportsDescription}
                onChange={(e) => setSportsDescription(e.target.value)}
                placeholder="Brief about the college sports culture, training and opportunities..."
                className="fac-textarea fac-textarea-sm"
              />
              <span className="fac-char-count">
                {sportsDescription.length} / 500
              </span>
            </div>

            <div className="fac-sports-inputs-row">
              <div className="fac-field">
                <label className="fac-label">
                  No. of Sports Offered <span className="fac-req">*</span>
                </label>
                <input
                  type="text"
                  value={sportsOfferedCount}
                  onChange={(e) => setSportsOfferedCount(e.target.value)}
                  placeholder="e.g. 12"
                  className="fac-input"
                />
              </div>

              <div className="fac-field">
                <label className="fac-label">Sports Coach / Trainer</label>
                <input
                  type="text"
                  value={sportsCoach}
                  onChange={(e) => setSportsCoach(e.target.value)}
                  placeholder="e.g. Mr. Ramesh (Athletics Coach)"
                  className="fac-input"
                />
              </div>
            </div>
          </div>

          <div className="fac-inner-box">
            <h4 className="fac-inner-heading">
              <span>⚡</span>
              <span>Quick Info (Optional)</span>
            </h4>

            <div className="fac-quick-grid">
              <div className="fac-quick-card">
                <span className="fac-quick-emoji">🏃</span>
                <strong className="fac-quick-num">{quickStats.sportsOffered}</strong>
                <span className="fac-quick-lbl">Sports Offered</span>
              </div>

              <div className="fac-quick-card">
                <span className="fac-quick-emoji">👥</span>
                <strong className="fac-quick-num">{quickStats.studentAthletes}</strong>
                <span className="fac-quick-lbl">Student Athletes</span>
              </div>

              <div className="fac-quick-card">
                <span className="fac-quick-emoji">🏆</span>
                <strong className="fac-quick-num">{quickStats.awardsWon}</strong>
                <span className="fac-quick-lbl">Awards Won</span>
              </div>

              <div className="fac-quick-card">
                <span className="fac-quick-emoji">⭐</span>
                <strong className="fac-quick-num">{quickStats.stateNationalReps}</strong>
                <span className="fac-quick-lbl">State / National Representatives</span>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Inner Row: Sports Achievements (Recent) | Student Achievers - Images */}
        <div className="fac-sports-two-col fac-mt-14">
          <div className="fac-inner-box">
            <div className="fac-inner-head-between">
              <h4 className="fac-inner-heading no-margin">
                <span>🏅</span>
                <span>Sports Achievements (Recent)</span>
              </h4>
              <button
                type="button"
                onClick={openAddAchievement}
                className="fac-add-ach-btn"
              >
                <span>+ Add Achievement</span>
              </button>
            </div>

            <div className="fac-ach-table-scroll">
              <table className="fac-ach-table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Event Image</th>
                    <th>Event / Competition</th>
                    <th>Achievement</th>
                    <th>Level</th>
                    <th>Year</th>
                    <th className="fac-th-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {achievements.map((row, idx) => (
                    <tr key={row.id}>
                      <td>{idx + 1}</td>
                      <td>
                        <div
                          className="fac-ach-event-img-box"
                          onClick={() =>
                            row.eventImage?.url
                              ? setPreviewEventPhoto({
                                  url: row.eventImage.url,
                                  title: `${row.event} — ${row.achievement}`,
                                })
                              : null
                          }
                          title={
                            row.eventImage?.url
                              ? 'Click to view event photo'
                              : 'No event photo'
                          }
                        >
                          {row.eventImage?.url ? (
                            <img
                              src={row.eventImage.url}
                              alt={row.event}
                              className="fac-ach-event-img"
                            />
                          ) : (
                            <span className="fac-ach-event-empty">🏆</span>
                          )}
                        </div>
                      </td>
                      <td className="fac-td-bold">{row.event}</td>
                      <td>{row.achievement}</td>
                      <td>{row.level}</td>
                      <td>{row.year}</td>
                      <td className="fac-td-right">
                        <button
                          type="button"
                          onClick={() => handleEditAchievement(row)}
                          title="Edit"
                          className="fac-icon-btn edit"
                        >
                          ✎
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteAchievement(row.id)}
                          title="Delete"
                          className="fac-icon-btn delete"
                        >
                          🗑
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="fac-inner-box">
            <div className="fac-inner-head-between">
              <h4 className="fac-inner-heading no-margin">
                <span>🖼️</span>
                <span>Student Achievers - Images</span>
              </h4>

              <label className="fac-add-img-pill">
                <span>+ Add Achievers Images</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png"
                  multiple
                  onChange={handleFilesUpload}
                  hidden
                />
              </label>
            </div>

            <div className="fac-achievers-body">
              <div className="fac-upload-drop-box">
                <span className="fac-upload-cloud">☁️↑</span>
                <p className="fac-upload-main-txt">Upload Achievers Photos</p>
                <p className="fac-upload-sub-txt">
                  JPG, PNG up to 5MB (Multiple files allowed)
                </p>
                <label className="fac-choose-files-btn">
                  <span>Choose Files</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png"
                    multiple
                    onChange={handleFilesUpload}
                    hidden
                  />
                </label>
              </div>

              <div className="fac-thumbs-row">
                {achieverPhotos.map((photo) => (
                  <div key={photo.id} className="fac-thumb-item">
                    <img
                      src={photo.url}
                      alt={photo.caption || 'Achiever'}
                      className="fac-thumb-img"
                    />
                    <button
                      type="button"
                      onClick={() => handleRemovePhoto(photo.id)}
                      className="fac-thumb-remove"
                      aria-label="Remove photo"
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Bottom Wizard Footer: <- Back | Save, Next -> */}
      <div className="fac-footer-nav">
        <button
          type="button"
          onClick={() => (onBack ? onBack() : null)}
          className="fac-btn-back"
        >
          <span>← Back</span>
        </button>

        <div className="fac-footer-right">
          <button
            type="button"
            onClick={handleSaveClick}
            className="fac-btn-save"
          >
            Save
          </button>

          <button
            type="button"
            onClick={handleNextClick}
            className="fac-btn-next"
          >
            <span>Next</span>
            <span>→</span>
          </button>
        </div>
      </div>

      {/* Add / Edit Achievement Modal */}
      {showAchievementModal && (
        <div
          className="fac-modal-backdrop"
          onClick={() => setShowAchievementModal(false)}
        >
          <div className="fac-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="fac-modal-head">
              <h4 className="fac-modal-title">
                {editingAchId !== null ? 'Edit Achievement' : 'Add Sports Achievement'}
              </h4>
              <button
                type="button"
                onClick={() => setShowAchievementModal(false)}
                className="fac-modal-close"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveAchievement} className="fac-modal-form">
              <div className="fac-field">
                <label className="fac-label">Event / Competition *</label>
                <input
                  type="text"
                  required
                  value={achForm.event}
                  onChange={(e) => setAchForm({ ...achForm, event: e.target.value })}
                  placeholder="e.g. Anna University Sports Meet"
                  className="fac-input"
                />
              </div>

              <div className="fac-field">
                <label className="fac-label">Achievement *</label>
                <input
                  type="text"
                  required
                  value={achForm.achievement}
                  onChange={(e) =>
                    setAchForm({ ...achForm, achievement: e.target.value })
                  }
                  placeholder="e.g. Gold Medal - Athletics (100m)"
                  className="fac-input"
                />
              </div>

              <div className="fac-modal-row-2">
                <div className="fac-field">
                  <label className="fac-label">Level</label>
                  <select
                    value={achForm.level}
                    onChange={(e) => setAchForm({ ...achForm, level: e.target.value })}
                    className="fac-select"
                  >
                    <option value="University">University</option>
                    <option value="State">State</option>
                    <option value="National">National</option>
                    <option value="Zonal">Zonal</option>
                  </select>
                </div>

                <div className="fac-field">
                  <label className="fac-label">Year</label>
                  <input
                    type="text"
                    value={achForm.year}
                    onChange={(e) => setAchForm({ ...achForm, year: e.target.value })}
                    placeholder="2025"
                    className="fac-input"
                  />
                </div>
              </div>

              {/* Event Image Upload Box (Max 5 MB) */}
              <div className="fac-field">
                <label className="fac-label">Event Image (Max 5 MB)</label>
                <div className="fac-ach-upload-box">
                  <div className="fac-ach-upload-row">
                    <div>
                      <p className="fac-ach-upload-title">Upload Event Photo</p>
                      <p className="fac-ach-upload-sub">
                        JPG, PNG, WebP • Max file size 5 MB
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => achFileInputRef.current?.click()}
                      className="fac-ach-upload-btn"
                    >
                      ↑ Choose Image
                    </button>
                  </div>

                  <input
                    ref={achFileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleAchievementImageChange}
                    hidden
                  />

                  {achImageError && (
                    <p className="fac-ach-upload-error">⚠️ {achImageError}</p>
                  )}

                  {achForm.eventImage?.url && (
                    <div className="fac-ach-upload-preview">
                      <img
                        src={achForm.eventImage.url}
                        alt={achForm.eventImage.name || 'Event preview'}
                        className="fac-ach-upload-thumb"
                      />
                      <div className="fac-ach-upload-info">
                        <span className="fac-ach-upload-fname">
                          {achForm.eventImage.name}
                        </span>
                        <span className="fac-ach-upload-fsize">
                          {achForm.eventImage.sizeMb} (Within 5 MB)
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setAchForm((prev) => ({ ...prev, eventImage: null }))
                        }
                        className="fac-ach-remove-btn"
                      >
                        Remove
                      </button>
                    </div>
                  )}
                </div>
              </div>

              <div className="fac-modal-footer">
                <button
                  type="button"
                  onClick={() => setShowAchievementModal(false)}
                  className="fac-btn-back"
                >
                  Cancel
                </button>
                <button type="submit" className="fac-btn-next">
                  Save Achievement
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Event Photo Lightbox Modal */}
      {previewEventPhoto && (
        <div
          className="fac-modal-backdrop"
          onClick={() => setPreviewEventPhoto(null)}
        >
          <div className="fac-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="fac-modal-head">
              <h4 className="fac-modal-title">{previewEventPhoto.title}</h4>
              <button
                type="button"
                onClick={() => setPreviewEventPhoto(null)}
                className="fac-modal-close"
              >
                ✕
              </button>
            </div>
            <img
              src={previewEventPhoto.url}
              alt={previewEventPhoto.title}
              style={{
                width: '100%',
                maxHeight: '380px',
                objectFit: 'contain',
                borderRadius: '10px',
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
}