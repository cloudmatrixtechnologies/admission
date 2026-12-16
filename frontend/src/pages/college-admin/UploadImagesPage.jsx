import React, { useState, useRef } from 'react';
import './UploadImagesPage.css';

const DEFAULT_CAMPUS_BANNER =
  'https://images.unsplash.com/photo-1562774053-701939374585?auto=format&fit=crop&w=1400&q=80';

const INITIAL_GALLERY = [
  {
    id: 'gal-1',
    url: 'https://images.unsplash.com/photo-1541339907198-e08756dedf3f?auto=format&fit=crop&w=800&q=75',
    caption: 'Campus View',
  },
  {
    id: 'gal-2',
    url: 'https://images.unsplash.com/photo-1507842217343-583bb7270b66?auto=format&fit=crop&w=800&q=75',
    caption: 'Library',
  },
  {
    id: 'gal-3',
    url: 'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?auto=format&fit=crop&w=800&q=75',
    caption: 'Computer Lab',
  },
  {
    id: 'gal-4',
    url: 'https://images.unsplash.com/photo-1505373877841-8d25f7d46678?auto=format&fit=crop&w=800&q=75',
    caption: 'Auditorium',
  },
  {
    id: 'gal-5',
    url: 'https://images.unsplash.com/photo-1574629810360-7efbbe195018?auto=format&fit=crop&w=800&q=75',
    caption: 'Sports Ground',
  },
  {
    id: 'gal-6',
    url: 'https://images.unsplash.com/photo-1554118811-1e0d58224f24?auto=format&fit=crop&w=800&q=75',
    caption: 'Cafeteria',
  },
];

const MAX_GALLERY_IMAGES = 20;

export default function UploadImagesPage({
  imagesData,
  collegeName: initialCollegeName = '',
  onImagesChange,
  onSetAdminBackground,
  onSave,
  onBack,
  onCancel,
  onSaveAndNext,
}) {
  const [activeTab, setActiveTab] = useState('cover'); // 'cover' | 'gallery'
  const [typedCollegeName, setTypedCollegeName] = useState(
    imagesData?.collegeName || initialCollegeName || ''
  );

  const [coverImage, setCoverImage] = useState(
    imagesData?.coverImage || DEFAULT_CAMPUS_BANNER
  );
  const [coverName, setCoverName] = useState(
    imagesData?.coverName || 'college-cover-banner.jpg'
  );
  const [coverBroken, setCoverBroken] = useState(false);
  const [isDraggingCover, setIsDraggingCover] = useState(false);

  const [wallpaperImage, setWallpaperImage] = useState(
    imagesData?.wallpaperImage || ''
  );
  const [adminBackgroundImage, setAdminBackgroundImage] = useState(
    imagesData?.adminBackgroundImage || ''
  );
  const [appliedNotice, setAppliedNotice] = useState('');

  const [galleryImages, setGalleryImages] = useState(
    imagesData?.galleryImages || INITIAL_GALLERY
  );
  const [isDraggingGallery, setIsDraggingGallery] = useState(false);

  const coverInputRef = useRef(null);
  const galleryInputRef = useRef(null);

  const buildPayload = (overrides = {}) => ({
    collegeName: typedCollegeName,
    coverImage,
    coverName,
    wallpaperImage,
    adminBackgroundImage,
    galleryImages,
    ...overrides,
  });

  const syncImagesState = (overrides = {}) => {
    if (typeof onImagesChange === 'function') {
      onImagesChange(buildPayload(overrides));
    }
  };

  const applyAdminBackgroundEverywhere = (imgUrl) => {
    setAdminBackgroundImage(imgUrl);

    if (typeof onSetAdminBackground === 'function') {
      onSetAdminBackground(imgUrl);
    }

    // Also attach to any College Admin root container if present in DOM with light overlay so image is clearly visible
    const adminRoot =
      document.querySelector('.cad-wrapper') ||
      document.querySelector('[data-college-admin-bg="true"]') ||
      document.querySelector('.admin-panel-root');

    if (adminRoot) {
      if (imgUrl) {
        adminRoot.style.backgroundImage = `linear-gradient(rgba(248, 250, 252, 0.22), rgba(248, 250, 252, 0.22)), url("${imgUrl}")`;
        adminRoot.style.backgroundSize = 'cover';
        adminRoot.style.backgroundPosition = 'center';
        adminRoot.style.backgroundAttachment = 'fixed';
      } else {
        adminRoot.style.backgroundImage = '';
      }
    }
  };

  const handleCollegeNameInput = (e) => {
    const val = e.target.value;
    setTypedCollegeName(val);
    syncImagesState({ collegeName: val });
  };

  const applyCoverFile = (file) => {
    if (!file) return;
    const objectUrl = URL.createObjectURL(file);
    setCoverImage(objectUrl);
    setCoverName(file.name);
    setCoverBroken(false);

    const nextWallpaper = wallpaperImage ? objectUrl : wallpaperImage;
    const nextAdminBg = adminBackgroundImage ? objectUrl : adminBackgroundImage;

    if (wallpaperImage) setWallpaperImage(objectUrl);
    if (adminBackgroundImage) {
      applyAdminBackgroundEverywhere(objectUrl);
    }

    syncImagesState({
      coverImage: objectUrl,
      coverName: file.name,
      wallpaperImage: nextWallpaper,
      adminBackgroundImage: nextAdminBg,
    });
  };

  const handleCoverFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      applyCoverFile(file);
    }
    e.target.value = '';
  };

  const handleCoverDrop = (e) => {
    e.preventDefault();
    setIsDraggingCover(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      applyCoverFile(file);
    }
  };

  const handleDeleteCover = () => {
    setCoverImage('');
    setCoverName('');
    setCoverBroken(false);
    syncImagesState({ coverImage: '', coverName: '' });
  };

  const handleSetAsWallpaper = (imgUrl = coverImage) => {
    if (!imgUrl) {
      alert('Please select or upload an image first.');
      return;
    }
    setWallpaperImage(imgUrl);
    setAppliedNotice('Image set as College Wallpaper!');
    syncImagesState({ wallpaperImage: imgUrl });
  };

  const handleSetAsBackground = (imgUrl = coverImage) => {
    if (!imgUrl) {
      alert('Please select or upload an image first.');
      return;
    }
    applyAdminBackgroundEverywhere(imgUrl);
    setAppliedNotice('College Admin background set!');
    syncImagesState({ adminBackgroundImage: imgUrl });
  };

  const handleClearDisplayOptions = () => {
    setWallpaperImage('');
    applyAdminBackgroundEverywhere('');
    setAppliedNotice('Wallpaper & Background cleared.');
    syncImagesState({ wallpaperImage: '', adminBackgroundImage: '' });
  };

  const applyGalleryFiles = (fileList) => {
    const files = Array.from(fileList || []);
    if (!files.length) return;

    const remainingSlots = Math.max(0, MAX_GALLERY_IMAGES - galleryImages.length);
    const selectedFiles = files.slice(0, remainingSlots);

    if (!selectedFiles.length) {
      alert(`Maximum ${MAX_GALLERY_IMAGES} gallery images allowed.`);
      return;
    }

    const added = selectedFiles.map((file, idx) => {
      const baseTitle = file.name
        .replace(/\.[^/.]+$/, '')
        .replace(/[-_]+/g, ' ');
      return {
        id: `gal-${Date.now()}-${idx}`,
        url: URL.createObjectURL(file),
        caption: baseTitle || `Gallery ${galleryImages.length + idx + 1}`,
      };
    });

    const nextGallery = [...galleryImages, ...added];
    setGalleryImages(nextGallery);
    syncImagesState({ galleryImages: nextGallery });
  };

  const handleGalleryFileChange = (e) => {
    if (e.target.files?.length) {
      applyGalleryFiles(e.target.files);
    }
    e.target.value = '';
  };

  const handleGalleryDrop = (e) => {
    e.preventDefault();
    setIsDraggingGallery(false);
    if (e.dataTransfer.files?.length) {
      applyGalleryFiles(e.dataTransfer.files);
    }
  };

  const handleRemoveGalleryItem = (id) => {
    const nextGallery = galleryImages.filter((item) => item.id !== id);
    setGalleryImages(nextGallery);
    syncImagesState({ galleryImages: nextGallery });
  };

  const handleSaveCollegeClick = () => {
    const payload = buildPayload();
    syncImagesState(payload);
    if (typeof onSaveAndNext === 'function') {
      onSaveAndNext(payload);
    } else if (typeof onSave === 'function') {
      onSave(payload);
    }
  };

  return (
    <div
      className="ui-container"
      style={{ background: 'transparent' }}
    >
      {/* Section Header + Typeable College Name Input */}
      <div className="ui-header-row">
        <div className="ui-section-intro">
          <div className="ui-section-icon">🖼️</div>
          <div>
            <h2 className="ui-section-title">Upload Images</h2>
            <p className="ui-section-sub">
              Add college cover image and gallery photos.
            </p>
          </div>
        </div>

        <div className="ui-college-type-wrap">
          <label htmlFor="ui-college-name-input" className="ui-college-type-label">
            College Name
          </label>
          <input
            id="ui-college-name-input"
            type="text"
            value={typedCollegeName}
            onChange={handleCollegeNameInput}
            placeholder="Type college name..."
            className="ui-college-type-input"
          />
        </div>
      </div>

      {/* Top Switch Tabs: College Cover Image | College Gallery */}
      <div className="ui-tabs-row">
        <button
          type="button"
          onClick={() => setActiveTab('cover')}
          className={`ui-tab-btn ${activeTab === 'cover' ? 'active' : ''}`}
        >
          <span>🖼️</span>
          <span>College Cover Image</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('gallery')}
          className={`ui-tab-btn ${activeTab === 'gallery' ? 'active' : ''}`}
        >
          <span>🏞️</span>
          <span>College Gallery</span>
        </button>
      </div>

      {/* TAB 1: COLLEGE COVER IMAGE */}
      {activeTab === 'cover' && (
        <section className="ui-main-card">
          <div className="ui-cover-grid">
            {/* Left Dropzone */}
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDraggingCover(true);
              }}
              onDragLeave={() => setIsDraggingCover(false)}
              onDrop={handleCoverDrop}
              className={`ui-dropzone ${isDraggingCover ? 'dragging' : ''}`}
            >
              <div className="ui-cloud-icon" aria-hidden="true">
                <svg
                  width="46"
                  height="34"
                  viewBox="0 0 48 34"
                  fill="none"
                  stroke="#0066ff"
                  strokeWidth="2.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M12.5 27h23a8.5 8.5 0 0 0 1.4-16.9A11 11 0 0 0 15.6 8.3 7.5 7.5 0 0 0 12.5 27z" />
                  <path d="M24 23V13" />
                  <path d="M19.5 17.5L24 13l4.5 4.5" />
                </svg>
              </div>

              <h3 className="ui-drop-title">Upload College Cover Image</h3>
              <p className="ui-drop-sub">
                Drag &amp; drop your image here or click to browse
              </p>

              <button
                type="button"
                onClick={() => coverInputRef.current?.click()}
                className="ui-choose-btn"
              >
                <span>↑</span>
                <span>Choose File</span>
              </button>

              <input
                ref={coverInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleCoverFileChange}
                hidden
              />

              <p className="ui-specs-text">
                JPG, PNG, WebP &nbsp;|&nbsp; Recommended: 1920 × 600 px &nbsp;|&nbsp; Max Size: 10 MB
              </p>
            </div>

            {/* Right Preview Card */}
            <div className="ui-preview-panel">
              <div className="ui-preview-header">
                <span className="ui-preview-eye">◎</span>
                <span className="ui-preview-label">Preview</span>
                {coverName && (
                  <span className="ui-preview-filename">{coverName}</span>
                )}
              </div>

              <div className="ui-preview-frame">
                {coverImage && !coverBroken ? (
                  <img
                    src={coverImage}
                    alt="College Cover Preview"
                    className="ui-preview-img"
                    onError={() => setCoverBroken(true)}
                  />
                ) : (
                  <div className="ui-campus-fallback">
                    <div className="ui-campus-sign">
                      {typedCollegeName.trim() || 'COLLEGE CAMPUS BANNER'}
                    </div>
                    <p className="ui-campus-sub">
                      Click Choose File or edit icon to upload cover photo
                    </p>
                  </div>
                )}

                <div className="ui-preview-actions">
                  <button
                    type="button"
                    onClick={() => coverInputRef.current?.click()}
                    title="Change Cover Image"
                    aria-label="Change Cover Image"
                    className="ui-action-float-btn edit"
                  >
                    ✎
                  </button>

                  {coverImage && (
                    <button
                      type="button"
                      onClick={handleDeleteCover}
                      title="Remove Cover Image"
                      aria-label="Remove Cover Image"
                      className="ui-action-float-btn delete"
                    >
                      🗑
                    </button>
                  )}
                </div>
              </div>

              {/* Set as Wallpaper & Set as Background (Sets College Admin Background) */}
              <div className="ui-display-options-bar">
                <div className="ui-display-btn-group">
                  <button
                    type="button"
                    onClick={() => handleSetAsWallpaper(coverImage)}
                    className={`ui-opt-action-btn ${
                      wallpaperImage === coverImage && coverImage ? 'active' : ''
                    }`}
                  >
                    <span>🖼️</span>
                    <span>Set as Wallpaper</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleSetAsBackground(coverImage)}
                    className={`ui-opt-action-btn ${
                      adminBackgroundImage === coverImage && coverImage ? 'active' : ''
                    }`}
                  >
                    <span>🎨</span>
                    <span>Set as Background</span>
                  </button>

                  {(wallpaperImage || adminBackgroundImage) && (
                    <button
                      type="button"
                      onClick={handleClearDisplayOptions}
                      className="ui-opt-reset-btn"
                    >
                      Clear
                    </button>
                  )}
                </div>

                {appliedNotice && (
                  <div className="ui-applied-status-row">
                    <span className="ui-applied-badge">✓ {appliedNotice}</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="ui-note-banner">
            <span className="ui-note-badge">i</span>
            <p className="ui-note-copy">
              <strong>Note:</strong> This image will be shown as the main banner on
              your college profile page. Clicking <strong>Set as Background</strong> applies
              it to the College Admin background.
            </p>
          </div>
        </section>
      )}

      {/* TAB 2: COLLEGE GALLERY */}
      {activeTab === 'gallery' && (
        <section className="ui-gallery-card">
          <div className="ui-gallery-top-bar">
            <div className="ui-gallery-head-left">
              <span className="ui-gallery-head-icon">🏞️</span>
              <div>
                <h3 className="ui-gallery-title">College Gallery</h3>
                <p className="ui-gallery-sub">
                  Upload multiple images of your campus, infrastructure, facilities, and student life.
                </p>
              </div>
            </div>

            <div className="ui-gallery-head-right">
              <span className="ui-gallery-count-pill">
                {galleryImages.length} / {MAX_GALLERY_IMAGES} Images
              </span>
              <button
                type="button"
                onClick={() => galleryInputRef.current?.click()}
                className="ui-add-gallery-btn"
              >
                <span>↑</span>
                <span>Add Gallery Images</span>
              </button>
            </div>
          </div>

          <div className="ui-gallery-content-row">
            <div
              role="button"
              tabIndex={0}
              onClick={() => galleryInputRef.current?.click()}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  galleryInputRef.current?.click();
                }
              }}
              onDragOver={(e) => {
                e.preventDefault();
                setIsDraggingGallery(true);
              }}
              onDragLeave={() => setIsDraggingGallery(false)}
              onDrop={handleGalleryDrop}
              className={`ui-gal-dropzone ${isDraggingGallery ? 'dragging' : ''}`}
            >
              <div className="ui-gal-cloud">
                <svg
                  width="36"
                  height="26"
                  viewBox="0 0 48 34"
                  fill="none"
                  stroke="#0066ff"
                  strokeWidth="2.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M12.5 27h23a8.5 8.5 0 0 0 1.4-16.9A11 11 0 0 0 15.6 8.3 7.5 7.5 0 0 0 12.5 27z" />
                  <path d="M24 23V13" />
                  <path d="M19.5 17.5L24 13l4.5 4.5" />
                </svg>
              </div>
              <p className="ui-gal-drop-bold">Drag &amp; Drop Images Here</p>
              <p className="ui-gal-drop-link">or Click to Browse</p>
              <p className="ui-gal-drop-meta">
                JPG, PNG, WebP
                <br />
                (Max 10 MB each)
              </p>
            </div>

            <input
              ref={galleryInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              onChange={handleGalleryFileChange}
              hidden
            />

            <div className="ui-gal-cards-grid">
              {galleryImages.map((item) => (
                <div key={item.id} className="ui-gal-card">
                  <div className="ui-gal-img-wrap">
                    <img
                      src={item.url}
                      alt={item.caption || 'Campus photo'}
                      className="ui-gal-img"
                    />
                    <button
                      type="button"
                      onClick={() => handleRemoveGalleryItem(item.id)}
                      aria-label={`Remove ${item.caption || 'image'}`}
                      className="ui-gal-close-badge"
                    >
                      ×
                    </button>
                  </div>
                  <div className="ui-gal-caption-bar">{item.caption}</div>
                  <div className="ui-gal-mini-actions">
                    <button
                      type="button"
                      onClick={() => handleSetAsWallpaper(item.url)}
                      className="ui-gal-mini-btn"
                    >
                      Wallpaper
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSetAsBackground(item.url)}
                      className="ui-gal-mini-btn"
                    >
                      Set BG
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Bottom Footer: <- Back | Cancel | ✓ Save College */}
      <div className="ui-footer-nav">
        <button
          type="button"
          onClick={() => (onBack ? onBack() : null)}
          className="ui-btn-back"
        >
          <span>← Back</span>
        </button>

        <div className="ui-footer-right">
          <button
            type="button"
            onClick={() => (onCancel ? onCancel() : null)}
            className="ui-btn-cancel"
          >
            Cancel
          </button>

          <button
            type="button"
            onClick={handleSaveCollegeClick}
            className="ui-btn-save-college"
          >
            <span>✓</span>
            <span>Save College</span>
          </button>
        </div>
      </div>
    </div>
  );
}