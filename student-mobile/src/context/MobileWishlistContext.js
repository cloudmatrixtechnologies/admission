import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
} from 'react';
import { apiRequest, USE_MOCK_AUTH } from '../services/mobileApiClient';
import { useMobileAuth } from './MobileAuthContext';

const MAX_COMPARE_COLLEGES = 3;
const MobileWishlistContext = createContext(null);

function normalizeCollegeWishlistItem(rawEntry) {
  const college = rawEntry?.college || rawEntry || {};
  const collegeId =
    college?._id || college?.id || rawEntry?.collegeId || null;

  return {
    wishlistItemId: rawEntry?.id || rawEntry?._id || null,
    id: collegeId,
    collegeId,
    itemType: 'college',
    collegeName: college?.collegeName || 'Unnamed College',
    category: college?.category || '',
    collegeType: college?.category || '',
    description: college?.description || '',
    address: college?.address || '',
    district: college?.district || '',
    city: college?.district || college?.city || '',
    state: college?.state || '',
    pincode: college?.pincode || '',
    website: college?.website || '',
    affiliation: college?.affiliation || '',
    thumbnailImageUrl: college?.thumbnailImageUrl || null,
    coverImageUrl: college?.coverImageUrl || null,
    savedAt: rawEntry?.createdAt
      ? new Date(rawEntry.createdAt).toLocaleDateString('en-GB', {
          day: 'numeric',
          month: 'short',
          year: 'numeric',
        })
      : '',
  };
}

function resolveStudentId(user, activeStudentId = null) {
  if (activeStudentId) return String(activeStudentId);
  const explicitStudentId =
    user?.student?.id ||
    user?.student?._id ||
    user?.studentProfileId ||
    null;
  if (explicitStudentId) return String(explicitStudentId);
  if (user?.role === 'student') {
    return String(user?.studentId || user?._id || user?.id || '') || null;
  }
  return null;
}

function getCollegeId(itemOrId) {
  if (!itemOrId) return null;
  if (typeof itemOrId === 'string') return itemOrId;
  return itemOrId.collegeId || itemOrId._id || itemOrId.id || null;
}

export function MobileWishlistProvider({ children }) {
  const { isAuthenticated, user } = useMobileAuth();
  const [activeStudentId, setActiveStudentId] = useState(null);
  const [wishlist, setWishlist] = useState([]);
  const [loadingWishlist, setLoadingWishlist] = useState(false);
  const [pendingWishlistAction, setPendingWishlistAction] = useState(null);
  const [compareCollegeIds, setCompareCollegeIds] = useState([]);
  const [authPromptVisible, setAuthPromptVisible] = useState(false);

  const studentId = resolveStudentId(user, activeStudentId);

  const refreshWishlist = useCallback(
    async (overrideStudentId = null) => {
      const targetId = overrideStudentId || studentId;
      if (USE_MOCK_AUTH || !isAuthenticated || !targetId) {
        if (!overrideStudentId) {
          setWishlist([]);
          setCompareCollegeIds([]);
        }
        return;
      }

      setLoadingWishlist(true);
      try {
        const res = await apiRequest(`/students/${targetId}/wishlist`);
        const items = Array.isArray(res?.wishlist)
          ? res.wishlist
          : Array.isArray(res?.data)
            ? res.data
            : [];
        setWishlist(
          items.map(normalizeCollegeWishlistItem).filter((i) => i.collegeId)
        );
      } catch {
        setWishlist([]);
      } finally {
        setLoadingWishlist(false);
      }
    },
    [isAuthenticated, studentId]
  );

  useEffect(() => {
    refreshWishlist();
  }, [refreshWishlist]);

  const isWishlisted = useCallback(
    (itemOrId) => {
      const targetId = getCollegeId(itemOrId);
      if (!targetId) return false;
      return wishlist.some((item) => item.collegeId === targetId);
    },
    [wishlist]
  );

  const handleHeartPress = useCallback(
    async (rawCollege) => {
      const collegeId = getCollegeId(rawCollege);
      if (!collegeId) return { requiresAuth: false, added: false };

      if (!isAuthenticated || !studentId) {
        setPendingWishlistAction({
          itemType: 'college',
          item: rawCollege,
        });
        setAuthPromptVisible(true);
        return { requiresAuth: true, added: false };
      }

      const exists = isWishlisted(collegeId);

      if (exists) {
        await apiRequest(`/students/${studentId}/wishlist/${collegeId}`, {
          method: 'DELETE',
        });
        setWishlist((prev) =>
          prev.filter((item) => item.collegeId !== collegeId)
        );
        setCompareCollegeIds((prev) =>
          prev.filter((cid) => cid !== collegeId)
        );
        return { requiresAuth: false, added: false };
      }

      try {
        await apiRequest(`/students/${studentId}/wishlist`, {
          method: 'POST',
          body: { collegeId },
        });
      } catch (err) {
        if (err?.status !== 409) throw err;
      }

      await refreshWishlist();
      return { requiresAuth: false, added: true };
    },
    [isAuthenticated, studentId, isWishlisted, refreshWishlist]
  );

  const commitPendingWishlistItem = useCallback(
    async (overrideStudentId = null) => {
      const targetId = overrideStudentId || studentId;
      if (!pendingWishlistAction?.item || !targetId) return null;

      const collegeId = getCollegeId(pendingWishlistAction.item);
      if (collegeId && !isWishlisted(collegeId)) {
        try {
          await apiRequest(`/students/${targetId}/wishlist`, {
            method: 'POST',
            body: { collegeId },
          });
        } catch (err) {
          if (err?.status !== 409) {
            // Keep UI responsive even if backend rejects duplicate
          }
        }
        await refreshWishlist(targetId);
      }

      const saved = pendingWishlistAction.item;
      setPendingWishlistAction(null);
      setAuthPromptVisible(false);
      return saved;
    },
    [studentId, pendingWishlistAction, isWishlisted, refreshWishlist]
  );

  const clearPendingWishlistAction = useCallback(() => {
    setPendingWishlistAction(null);
    setAuthPromptVisible(false);
  }, []);

  const removeWishlistItem = useCallback(
    async (itemOrId) => {
      const collegeId = getCollegeId(itemOrId);
      if (!collegeId || !studentId) return;

      await apiRequest(`/students/${studentId}/wishlist/${collegeId}`, {
        method: 'DELETE',
      });
      setWishlist((prev) => prev.filter((item) => item.collegeId !== collegeId));
      setCompareCollegeIds((prev) => prev.filter((cid) => cid !== collegeId));
    },
    [studentId]
  );

  const toggleCompareCollege = useCallback(
    (itemOrCollegeId) => {
      const collegeId = getCollegeId(itemOrCollegeId);
      if (!collegeId || !isWishlisted(collegeId)) return;

      setCompareCollegeIds((prev) => {
        if (prev.includes(collegeId)) {
          return prev.filter((id) => id !== collegeId);
        }
        if (prev.length >= MAX_COMPARE_COLLEGES) return prev;
        return [...prev, collegeId];
      });
    },
    [isWishlisted]
  );

  return (
    <MobileWishlistContext.Provider
      value={{
        wishlist,
        collegeWishlistItems: wishlist,
        courseWishlistItems: [],
        wishlistCount: wishlist.length,
        loadingWishlist,
        activeStudentId,
        setActiveStudentId,
        refreshWishlist,
        isWishlisted,
        handleHeartPress,
        toggleWishlistItem: handleHeartPress,
        removeWishlistItem,
        pendingWishlistAction,
        authPromptVisible,
        setAuthPromptVisible,
        commitPendingWishlistItem,
        clearPendingWishlistAction,
        compareCollegeIds,
        canCompareItem: (item) => item?.itemType === 'college',
        isSelectedForCompare: (collegeId) =>
          Boolean(collegeId) && compareCollegeIds.includes(collegeId),
        toggleCompareCollege,
        clearCompareColleges: () => setCompareCollegeIds([]),
      }}
    >
      {children}
    </MobileWishlistContext.Provider>
  );
}

export function useMobileWishlist() {
  const ctx = useContext(MobileWishlistContext);
  if (!ctx) {
    throw new Error(
      'useMobileWishlist must be used inside MobileWishlistProvider'
    );
  }
  return ctx;
}