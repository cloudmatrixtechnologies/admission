// src/pages/HomePage.jsx
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import HeroBanner from '../components/home/HeroBanner';
import StreamCategories from '../components/home/StreamCategories';
import FeaturedColleges from '../components/home/FeaturedColleges';
import PlatformHighlights from '../components/home/PlatformHighlights';
import WishlistAuthModal from '../components/auth/WishlistAuthModal';
import { useAuth } from '../context/AuthContext';
import { getHomeFeedColleges } from '../services/collegeService';
import {
  getStudentWishlist,
  addCollegeToWishlist,
  removeCollegeFromWishlist,
} from '../services/wishlistService';

const getCollegeId = (college) =>
  college?._id || college?.collegeId || college?.id || '';

export default function HomePage({ onWishlistUpdate }) {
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
  const [appliedSearchQuery, setAppliedSearchQuery] = useState('');
  const [selectedStream, setSelectedStream] = useState('');

  // React state only (no sessionStorage) for guest wishlist handoff
  const [pendingCollege, setPendingCollege] = useState(null);
  const [isWishlistAuthOpen, setIsWishlistAuthOpen] = useState(false);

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
        getHomeFeedColleges({
          searchQuery: appliedSearchQuery,
          selectedStream,
        }),
        !loadingAuth ? fetchWishlistIds() : Promise.resolve(new Set()),
      ]);

      const list = Array.isArray(collegeResponse?.data)
        ? collegeResponse.data
        : collegeResponse?.data?.topColleges || [];

   setColleges(
        list.map((c) => {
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
      setError(err?.message || 'Failed to fetch colleges from server.');
    } finally {
      setLoading(false);
    }
  }, [appliedSearchQuery, selectedStream, loadingAuth, fetchWishlistIds]);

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

  const handleSearchSubmit = (query) => {
    const cleanQuery = typeof query === 'string' ? query.trim() : '';
    setAppliedSearchQuery(cleanQuery);

    const lower = cleanQuery.toLowerCase();
    if (lower === 'iti') setSelectedStream('ITI');
    else if (lower === 'engineering') setSelectedStream('Engineering');
    else if (lower === 'medical') setSelectedStream('Medical');
    else if (lower === 'diploma') setSelectedStream('Diploma');
    else if (lower === 'arts & science' || lower === 'arts') {
      setSelectedStream('Arts & Science');
    }
  };

  const handleSelectStream = (stream) => {
    setSelectedStream((prev) => (prev === stream ? '' : stream));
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

  const displayedColleges = useMemo(() => {
    return colleges.filter((c) => {
      if (appliedSearchQuery) {
        const q = appliedSearchQuery.toLowerCase();
        const matchName = c.collegeName?.toLowerCase().includes(q);
        const matchType = c.collegeType?.toLowerCase().includes(q);
        const matchCity = (c.district || c.city)?.toLowerCase().includes(q);
        if (!matchName && !matchType && !matchCity) return false;
      }

      if (selectedStream) {
        if (c.collegeType?.toLowerCase() !== selectedStream.toLowerCase()) {
          return false;
        }
      }

      return true;
    });
  }, [colleges, appliedSearchQuery, selectedStream]);

  return (
    <div className="homepage-container">
      <HeroBanner
        searchQuery={appliedSearchQuery}
        onSearchSubmit={handleSearchSubmit}
        onSelectStream={handleSelectStream}
      />
      <StreamCategories
        selectedStream={selectedStream}
        onSelectStream={handleSelectStream}
      />
      <FeaturedColleges
        colleges={displayedColleges}
        selectedStream={selectedStream}
        loading={loading}
        error={error}
        onRetry={fetchColleges}
        onToggleWishlist={handleToggleWishlist}
      />
      <PlatformHighlights />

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