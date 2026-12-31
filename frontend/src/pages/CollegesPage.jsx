// src/pages/CollegesPage.jsx
import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { searchCollegesSmart } from '../services/smartCollegeSearch';
import CollegeCard from '../components/home/CollegeCard';
import WishlistAuthModal from '../components/auth/WishlistAuthModal';
import { useAuth } from '../context/AuthContext';
import { getPublishedColleges } from '../services/collegeService';
import {
  getStudentWishlist,
  addCollegeToWishlist,
  removeCollegeFromWishlist,
} from '../services/wishlistService';
import './CollegesPage.css';

const DICTIONARY = [
  'Engineering',
  'Paramedical',
  'Arts & Science',
  'Diploma',
  'ITI',
  'Polytechnic',
  'Technology',
  'Autonomous',
  'Government',
  'Sarada',
  'Vinayaka',
  'Sona',
  'PSG',
];

const SORT_OPTIONS = [
  { id: 'relevance', label: 'Relevance' },
  { id: 'rating', label: 'Rating: High to Low' },
  { id: 'fee-low', label: 'Fees: Low to High' },
  { id: 'fee-high', label: 'Fees: High to Low' },
];

const STREAM_ITEMS = [
  {
    id: 'Engineering',
    label: 'Engineering',
    accentColor: '#2563eb',
    bgColor: '#eff6ff',
    icon: (
      <svg
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <circle cx="12" cy="12" r="3" />
        <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
      </svg>
    ),
  },
  {
    id: 'Arts & Science',
    label: 'Arts & Science',
    accentColor: '#7c3aed',
    bgColor: '#f5f3ff',
    icon: (
      <svg
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M3 21h18M3 10h18M5 10v11M19 10v11M9 10v11M15 10v11M12 2L2 7h20L12 2z" />
      </svg>
    ),
  },
  {
    id: 'Paramedical',
    label: 'Paramedical',
    accentColor: '#059669',
    bgColor: '#ecfdf5',
    icon: (
      <svg
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M12 5v14M5 12h14" />
      </svg>
    ),
  },
  {
    id: 'Diploma',
    label: 'Diploma',
    accentColor: '#0284c7',
    bgColor: '#f0f9ff',
    icon: (
      <svg
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
        <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
        <line x1="12" y1="6" x2="16" y2="6" />
        <line x1="12" y1="10" x2="16" y2="10" />
      </svg>
    ),
  },
  {
    id: 'ITI',
    label: 'ITI',
    accentColor: '#ea580c',
    bgColor: '#fff7ed',
    icon: (
      <svg
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" />
      </svg>
    ),
  },
];

const ITEMS_PER_PAGE = 9;

const getCollegeId = (college) =>
  college?._id || college?.collegeId || college?.id || '';

function getLevenshteinDistance(a, b) {
  const s1 = a.toLowerCase();
  const s2 = b.toLowerCase();
  const matrix = Array.from({ length: s2.length + 1 }, () => []);

  for (let i = 0; i <= s2.length; i++) matrix[i][0] = i;
  for (let j = 0; j <= s1.length; j++) matrix[0][j] = j;

  for (let i = 1; i <= s2.length; i++) {
    for (let j = 1; j <= s1.length; j++) {
      if (s2.charAt(i - 1) === s1.charAt(j - 1)) {
        matrix[i][j] = matrix[i - 1][j - 1];
      } else {
        matrix[i][j] = Math.min(
          matrix[i - 1][j - 1] + 1,
          matrix[i][j - 1] + 1,
          matrix[i - 1][j] + 1
        );
      }
    }
  }
  return matrix[s2.length][s1.length];
}

export default function CollegesPage({ onWishlistUpdate }) {
  const [searchParams] = useSearchParams();
  const courseFilter = (searchParams.get('course') || '').trim();

  const { user, isAuthenticated, loadingAuth } = useAuth();

  const studentId =
    user?.studentId ||
    user?.student?._id ||
    user?.studentProfileId ||
    user?.studentProfile?._id ||
    user?._id ||
    user?.id ||
    '';

  const [colleges, setColleges] = useState([]);
  const [wishlistIds, setWishlistIds] = useState(() => new Set());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // React state only (no sessionStorage) for guest wishlist handoff
  const [pendingCollege, setPendingCollege] = useState(null);
  const [isWishlistAuthOpen, setIsWishlistAuthOpen] = useState(false);

  // Staged filter state (typing doesn't filter colleges immediately)
  const [searchQuery, setSearchQuery] = useState('');
  const [suggestedWord, setSuggestedWord] = useState('');
  const [selectedTypes, setSelectedTypes] = useState([]);
  const [selectedLevels, setSelectedLevels] = useState([]);
  const [maxFee, setMaxFee] = useState(500000);

  // Active filter state that controls the visible catalog
  const [appliedFilters, setAppliedFilters] = useState({
    search: '',
    types: [],
    levels: [],
    fee: 500000,
  });

  // Custom Dropdown State
  const [sortBy, setSortBy] = useState('relevance');
  const [isSortOpen, setIsSortOpen] = useState(false);
  const sortRef = useRef(null);

  const [viewMode, setViewMode] = useState('grid');
  const [currentPage, setCurrentPage] = useState(1);

  // Close custom dropdown on outside click
  useEffect(() => {
    function handleClickOutside(event) {
      if (sortRef.current && !sortRef.current.contains(event.target)) {
        setIsSortOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const fetchWishlistIds = useCallback(async () => {
    if (!isAuthenticated || !studentId) {
      setWishlistIds(new Set());
      if (onWishlistUpdate) onWishlistUpdate(0);
      return new Set();
    }

    try {
      const response = await getStudentWishlist(studentId);
      const rawList = Array.isArray(response?.wishlist) ? response.wishlist : [];
      const ids = new Set(
        rawList
          .filter((item) => item?.college)
          .map((item) => getCollegeId(item.college))
          .filter(Boolean)
      );
      setWishlistIds(ids);
      if (onWishlistUpdate) onWishlistUpdate(ids.size);
      return ids;
    } catch {
      setWishlistIds(new Set());
      return new Set();
    }
  }, [isAuthenticated, studentId, onWishlistUpdate]);

  const fetchColleges = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [collegeResponse, savedIds] = await Promise.all([
        getPublishedColleges({}),
        !loadingAuth ? fetchWishlistIds() : Promise.resolve(new Set()),
      ]);

      const liveList = Array.isArray(collegeResponse?.data)
        ? collegeResponse.data
        : collegeResponse?.data?.topColleges || [];
setColleges(
        liveList.map((c) => {
          const id = getCollegeId(c);
          return {
            ...c,
            collegeId: id,
            collegeType: c.collegeType || c.category || '',
            thumbnailImage: c.thumbnailImageUrl || c.thumbnailImage || null,
            coverImage: c.coverImageUrl || c.coverImage || null,
            isWishlisted: savedIds.has(id),
          };
        })
      );
    } catch (err) {
      setColleges([]);
      setError(err?.message || 'Failed to load colleges from server.');
    } finally {
      setLoading(false);
    }
  }, [loadingAuth, fetchWishlistIds]);

  useEffect(() => {
    fetchColleges();
  }, [fetchColleges]);

  useEffect(() => {
    setColleges((prev) =>
      prev.map((c) => ({
        ...c,
        isWishlisted: wishlistIds.has(getCollegeId(c)),
      }))
    );
  }, [wishlistIds]);

  // Spell-check suggestion logic
  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (!trimmed || trimmed.length < 3) {
      setSuggestedWord('');
      return;
    }

    let bestMatch = '';
    let smallestDistance = Infinity;

    for (const word of DICTIONARY) {
      const dist = getLevenshteinDistance(trimmed, word);
      if (dist > 0 && dist <= 2 && dist < smallestDistance) {
        smallestDistance = dist;
        bestMatch = word;
      }
    }

    setSuggestedWord(bestMatch);
  }, [searchQuery]);

  const handleSearchSubmit = (e) => {
    if (e) e.preventDefault();
    const query = searchQuery.trim();
    const lowerQuery = query.toLowerCase();

    const matchingStream = STREAM_ITEMS.find(
      (s) => s.id.toLowerCase() === lowerQuery
    );

    let nextTypes = selectedTypes;
    if (matchingStream) {
      nextTypes = [matchingStream.id];
      setSelectedTypes([matchingStream.id]);
    }

    setAppliedFilters((prev) => ({
      ...prev,
      search: query,
      types: nextTypes,
    }));
    setCurrentPage(1);
  };

  const handleApplySuggestion = () => {
    setSearchQuery(suggestedWord);
    setSuggestedWord('');
    setAppliedFilters((prev) => ({ ...prev, search: suggestedWord }));
    setCurrentPage(1);
  };

  const handleTypeToggle = (type) => {
    setSelectedTypes((prev) =>
      prev.includes(type) ? prev.filter((t) => t !== type) : [...prev, type]
    );
  };

  const handleLevelToggle = (level) => {
    setSelectedLevels((prev) =>
      prev.includes(level) ? prev.filter((l) => l !== level) : [...prev, level]
    );
  };

  const handleQuickStreamClick = (streamId) => {
    const isAlreadyActive =
      appliedFilters.types.length === 1 && appliedFilters.types[0] === streamId;
    const nextTypes = isAlreadyActive ? [] : [streamId];
    setSelectedTypes(nextTypes);
    setAppliedFilters((prev) => ({
      ...prev,
      types: nextTypes,
    }));
    setCurrentPage(1);
  };

  const handleApplyFilters = () => {
    setAppliedFilters({
      search: searchQuery.trim(),
      types: selectedTypes,
      levels: selectedLevels,
      fee: maxFee,
    });
    setCurrentPage(1);
  };

  const handleResetFilters = () => {
    setSearchQuery('');
    setSuggestedWord('');
    setSelectedTypes([]);
    setSelectedLevels([]);
    setMaxFee(500000);
    setAppliedFilters({
      search: '',
      types: [],
      levels: [],
      fee: 500000,
    });
    setSortBy('relevance');
    setCurrentPage(1);
  };

  const handleSelectSort = (optionId) => {
    setSortBy(optionId);
    setIsSortOpen(false);
  };

  const commitWishlistToggle = async (collegeId, forceAdd = false) => {
    if (!studentId || !collegeId) return;

    const isAlreadySaved = wishlistIds.has(collegeId);
    if (isAlreadySaved && forceAdd) return;

    try {
      if (isAlreadySaved && !forceAdd) {
        await removeCollegeFromWishlist(studentId, collegeId);
        setWishlistIds((prev) => {
          const next = new Set(prev);
          next.delete(collegeId);
          if (onWishlistUpdate) onWishlistUpdate(next.size);
          return next;
        });
      } else {
        await addCollegeToWishlist(studentId, collegeId);
        setWishlistIds((prev) => {
          const next = new Set(prev);
          next.add(collegeId);
          if (onWishlistUpdate) onWishlistUpdate(next.size);
          return next;
        });
      }
    } catch (err) {
      setError(err?.message || 'Unable to update wishlist.');
    }
  };

  const handleToggleWishlist = (collegeId) => {
    if (!collegeId) return;

    if (!isAuthenticated || !studentId) {
      const targetCollege = colleges.find((c) => getCollegeId(c) === collegeId);
      if (targetCollege) {
        setPendingCollege(targetCollege);
        setIsWishlistAuthOpen(true);
      }
      return;
    }

    commitWishlistToggle(collegeId);
  };

  const handleWishlistRegistrationComplete = async ({ college }) => {
    const targetId = getCollegeId(college) || getCollegeId(pendingCollege);
    setIsWishlistAuthOpen(false);
    setPendingCollege(null);

    const savedIds = await fetchWishlistIds();
    if (targetId && !savedIds.has(targetId)) {
      await commitWishlistToggle(targetId, true);
    }
  };

  const filteredColleges = useMemo(() => {
    const baseList = appliedFilters.search
      ? searchCollegesSmart(appliedFilters.search, colleges).results
      : colleges;

    return baseList
      .filter((college) => {
        if (appliedFilters.types.length > 0) {
          if (!appliedFilters.types.includes(college.collegeType)) return false;
        }

        if (appliedFilters.levels.length > 0) {
          const hasLevel = college.courseLevels?.some((lvl) =>
            appliedFilters.levels.includes(lvl)
          );
          if (!hasLevel) return false;
        }

        if (college.feeRange?.minFee && college.feeRange.minFee > appliedFilters.fee) {
          return false;
        }

        if (courseFilter) {
          const q = courseFilter.toLowerCase();
          const hasCourse =
            Array.isArray(college.coursesOffered) &&
            college.coursesOffered.some((c) =>
              String(c?.courseName || c?.name || '').toLowerCase().includes(q)
            );
          if (!hasCourse) return false;
        }

        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'rating') return (Number(b.rating) || 0) - (Number(a.rating) || 0);
        if (sortBy === 'fee-low') return (a.feeRange?.minFee || 0) - (b.feeRange?.minFee || 0);
        if (sortBy === 'fee-high') return (b.feeRange?.maxFee || 0) - (a.feeRange?.maxFee || 0);
        return 0;
      });
  }, [colleges, appliedFilters, sortBy, courseFilter]);

  const totalItems = filteredColleges.length;
  const totalPages = Math.ceil(totalItems / ITEMS_PER_PAGE) || 1;
  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
  const currentSlotItems = filteredColleges.slice(startIndex, startIndex + ITEMS_PER_PAGE);

  const currentSortLabel = SORT_OPTIONS.find((opt) => opt.id === sortBy)?.label || 'Relevance';

  return (
    <div className="colleges-page-container">
      {/* Top Banner */}
      <section className="colleges-top-banner">
        <div className="banner-fluid-inner">
          <div className="banner-left-content">
            <nav className="catalog-breadcrumbs" aria-label="Breadcrumb">
              <a href="/" className="crumb-link">Home</a>
              <span className="crumb-slash">/</span>
              <span className="crumb-current">Colleges</span>
            </nav>
            <h1 className="banner-title">Explore Colleges</h1>
            <p className="banner-subtitle">
              Discover top colleges, compare courses, fees, eligibility, and facilities. Find the best college for your future without login.
            </p>
          </div>
        </div>
      </section>

      {/* Horizontal Top Stream Category Strip */}
      <section className="colleges-stream-strip-section">
        <div className="stream-strip-inner">
          {STREAM_ITEMS.map((item) => {
            const isSelected = appliedFilters.types.includes(item.id);
            const streamCount = colleges.filter((c) => c.collegeType === item.id).length;
            return (
              <button
                key={item.id}
                type="button"
                className={`stream-strip-pill ${isSelected ? 'active' : ''}`}
                onClick={() => handleQuickStreamClick(item.id)}
              >
                <span
                  className="stream-pill-icon"
                  style={{
                    backgroundColor: isSelected ? 'rgba(255, 255, 255, 0.2)' : item.bgColor,
                    color: isSelected ? '#ffffff' : item.accentColor,
                    borderRadius: '8px',
                    width: '36px',
                    height: '36px',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  {item.icon}
                </span>
                <div className="stream-pill-text">
                  <span className="stream-pill-title">{item.label}</span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Main End-to-End Catalog Workspace */}
      <div className="catalog-fluid-layout">
        {/* Left Filter Sidebar */}
        <aside className="catalog-sidebar">
          <div className="sidebar-header">
            <h3>Filters</h3>
            <button type="button" className="btn-reset" onClick={handleResetFilters}>
              Reset All
            </button>
          </div>

          <div className="filter-group">
            <label className="filter-title">Search College</label>
            <form className="search-field-wrap" onSubmit={handleSearchSubmit}>
              <input
                type="text"
                placeholder="Search college, ITI, course..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              <button type="submit" className="btn-search-trigger" title="Search colleges">
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <circle cx="11" cy="11" r="8" />
                  <line x1="21" y1="21" x2="16.65" y2="16.65" />
                </svg>
                <span>Search</span>
              </button>
            </form>
            {suggestedWord && (
              <div className="typo-suggestion-box">
                <span>Did you mean:</span>
                <button type="button" onClick={handleApplySuggestion}>
                  "{suggestedWord}"?
                </button>
              </div>
            )}
          </div>

          <div className="filter-group">
            <label className="filter-title">College Type</label>
            <div className="checkbox-list">
              {['Engineering', 'Arts & Science', 'Paramedical', 'Diploma', 'ITI'].map((type) => (
                <label key={type} className="checkbox-item">
                  <input
                    type="checkbox"
                    checked={selectedTypes.includes(type)}
                    onChange={() => handleTypeToggle(type)}
                  />
                  <span>{type}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="filter-group">
            <label className="filter-title">Course Level</label>
            <div className="checkbox-list">
              {['UG', 'PG', 'Diploma', 'ITI'].map((level) => (
                <label key={level} className="checkbox-item">
                  <input
                    type="checkbox"
                    checked={selectedLevels.includes(level)}
                    onChange={() => handleLevelToggle(level)}
                  />
                  <span>{level}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="filter-group">
            <div className="fee-label-row">
              <label className="filter-title">Max Annual Tuition</label>
              <span className="fee-val-text">₹{Number(maxFee).toLocaleString()}</span>
            </div>
            <input
              type="range"
              min="10000"
              max="500000"
              step="10000"
              value={maxFee}
              onChange={(e) => setMaxFee(Number(e.target.value))}
              className="fee-slider"
            />
            <div className="fee-ticks">
              <span>₹10k</span>
              <span>₹2.5L</span>
              <span>₹5L+</span>
            </div>
          </div>

          <div className="filter-bottom-actions">
            <button
              type="button"
              className="btn-apply-filters"
              onClick={handleApplyFilters}
            >
              Apply Filters
            </button>
          </div>
        </aside>

        {/* Right College Cards Workspace */}
        <main className="catalog-main">
          <div className="catalog-toolbar">
            <div className="view-mode-selector">
              <span className="view-label">View:</span>
              <div className="view-toggle-capsule">
                <button
                  type="button"
                  className={`btn-view-toggle ${viewMode === 'grid' ? 'active' : ''}`}
                  onClick={() => setViewMode('grid')}
                  title="Grid View"
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                    <rect x="3" y="3" width="7" height="7" rx="1.5" />
                    <rect x="14" y="3" width="7" height="7" rx="1.5" />
                    <rect x="14" y="14" width="7" height="7" rx="1.5" />
                    <rect x="3" y="14" width="7" height="7" rx="1.5" />
                  </svg>
                </button>
                <button
                  type="button"
                  className={`btn-view-toggle ${viewMode === 'list' ? 'active' : ''}`}
                  onClick={() => setViewMode('list')}
                  title="List View"
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                    <rect x="3" y="4" width="18" height="3" rx="1" />
                    <rect x="3" y="10.5" width="18" height="3" rx="1" />
                    <rect x="3" y="17" width="18" height="3" rx="1" />
                  </svg>
                </button>
              </div>
            </div>

            <div className="custom-sort-wrapper" ref={sortRef}>
              <span className="sort-label">Sort By:</span>
              <div className="custom-dropdown-container">
                <button
                  type="button"
                  className={`custom-dropdown-trigger ${isSortOpen ? 'open' : ''}`}
                  onClick={() => setIsSortOpen((prev) => !prev)}
                  aria-haspopup="listbox"
                  aria-expanded={isSortOpen}
                >
                  <svg className="sort-filter-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                    <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" />
                  </svg>
                  <span className="selected-sort-text">{currentSortLabel}</span>
                  <svg className={`sort-chevron ${isSortOpen ? 'rotate' : ''}`} width="12" height="12" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" />
                  </svg>
                </button>

                {isSortOpen && (
                  <ul className="custom-dropdown-menu" role="listbox">
                    {SORT_OPTIONS.map((opt) => {
                      const isSelected = opt.id === sortBy;
                      return (
                        <li
                          key={opt.id}
                          className={`custom-dropdown-item ${isSelected ? 'selected' : ''}`}
                          onClick={() => handleSelectSort(opt.id)}
                          role="option"
                          aria-selected={isSelected}
                        >
                          <span>{opt.label}</span>
                          {isSelected && <span className="item-check">✓</span>}
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </div>
          </div>

          {/* Dynamic Grid / List Display */}
          <div className={viewMode === 'list' ? 'catalog-list' : 'catalog-grid'}>
            {loading ? (
              <div className="no-colleges-found-box">
                <p>Loading colleges...</p>
              </div>
            ) : error ? (
              <div className="no-colleges-found-box">
                <span className="no-colleges-icon">!</span>
                <h4>Unable to load colleges</h4>
                <p>{error}</p>
                <button type="button" className="btn-reset-search" onClick={fetchColleges}>
                  Retry
                </button>
              </div>
            ) : currentSlotItems.length > 0 ? (
              currentSlotItems.map((college) => (
                <CollegeCard
                  key={college.collegeId}
                  college={college}
                  selectedCourse={courseFilter}
                  onToggleWishlist={handleToggleWishlist}
                />
              ))
            ) : (
              <div className="no-colleges-found-box">
                <h4>No colleges found matching "{appliedFilters.search || courseFilter || 'your filters'}"</h4>
                <p>Try resetting the filters or searching with a different keyword.</p>
                <button type="button" className="btn-reset-search" onClick={handleResetFilters}>
                  Clear All Filters
                </button>
              </div>
            )}
          </div>

          {/* Bottom Pagination */}
          {!loading && !error && totalPages > 1 && (
            <div className="pagination-bar">
              <button
                type="button"
                className="btn-page"
                disabled={currentPage === 1}
                onClick={() => setCurrentPage((p) => Math.max(p - 1, 1))}
              >
                ← Prev
              </button>

              <div className="page-numbers">
                {[...Array(totalPages)].map((_, i) => {
                  const pageNum = i + 1;
                  return (
                    <button
                      key={pageNum}
                      type="button"
                      className={`page-num ${currentPage === pageNum ? 'active' : ''}`}
                      onClick={() => setCurrentPage(pageNum)}
                    >
                      {pageNum}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                className="btn-page"
                disabled={currentPage === totalPages}
                onClick={() => setCurrentPage((p) => Math.min(p + 1, totalPages))}
              >
                Next →
              </button>
            </div>
          )}
        </main>
      </div>

      <WishlistAuthModal
        isOpen={isWishlistAuthOpen}
        onClose={() => {
          setIsWishlistAuthOpen(false);
          setPendingCollege(null);
        }}
        pendingCollege={pendingCollege}
        onRegistrationComplete={handleWishlistRegistrationComplete}
      />
    </div>
  );
}