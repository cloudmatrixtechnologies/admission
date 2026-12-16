import React, { createContext, useContext, useState, useEffect } from 'react';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { apiRequest, USE_MOCK_AUTH } from '../services/mobileApiClient';
import { useMobileAuth } from './MobileAuthContext';

const WISHLIST_KEY = 'admizan_mobile_wishlist';
const MAX_COMPARE_COLLEGES = 3;

const MobileWishlistContext = createContext(null);

function normalizeWishlistEntry(rawItem, explicitType) {
  const itemType =
    explicitType ||
    rawItem?.itemType ||
    (rawItem?.courseId && !rawItem?.collegeId ? 'course' : 'college');

  const id =
    itemType === 'course'
      ? rawItem?.courseId || rawItem?.id
      : rawItem?.collegeId || rawItem?.id;

  return {
    ...rawItem,
    id,
    itemType,
    collegeId: rawItem?.collegeId || (itemType === 'college' ? id : null),
    courseId: rawItem?.courseId || (itemType === 'course' ? id : null),
    savedAt:
      rawItem?.savedAt ||
      new Date().toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      }),
  };
}

export function MobileWishlistProvider({ children }) {
  const { isAuthenticated, user } = useMobileAuth();
  const [wishlist, setWishlist] = useState([]);
  const [pendingWishlistAction, setPendingWishlistAction] = useState(null);
  const [compareCollegeIds, setCompareCollegeIds] = useState([]);
  const [authPromptVisible, setAuthPromptVisible] = useState(false);

  useEffect(() => {
    async function loadWishlist() {
      try {
        const raw =
          Platform.OS === 'web'
            ? localStorage.getItem(WISHLIST_KEY)
            : await AsyncStorage.getItem(WISHLIST_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) {
            setWishlist(parsed.map((entry) => normalizeWishlistEntry(entry)));
          }
        }
      } catch {
        setWishlist([]);
      }
    }
    loadWishlist();
  }, []);

  const persist = async (nextList) => {
    setWishlist(nextList);
    try {
      const serialized = JSON.stringify(nextList);
      if (Platform.OS === 'web') {
        localStorage.setItem(WISHLIST_KEY, serialized);
      } else {
        await AsyncStorage.setItem(WISHLIST_KEY, serialized);
      }
    } catch {
      // Ignore storage errors
    }
  };

  const syncWishlistToBackend = async (entry, action = 'toggle') => {
    if (USE_MOCK_AUTH || !isAuthenticated) return;
    try {
      await apiRequest('/wishlist/toggle', {
        method: 'POST',
        body: {
          action,
          itemType: entry.itemType,
          collegeId: entry.collegeId || null,
          courseId: entry.courseId || null,
          leadSource: 'MOBILE_APP',
          studentMobile: user?.mobileNumber || null,
        },
      });
    } catch {
      // Keep local state resilient if backend endpoint is still syncing
    }
  };

  const getEntryId = (item, explicitType) => {
    const normalized = normalizeWishlistEntry(item, explicitType);
    return normalized.id;
  };

  const isWishlisted = (itemOrId, explicitType) => {
    if (!itemOrId) return false;
    const targetId =
      typeof itemOrId === 'object' ? getEntryId(itemOrId, explicitType) : itemOrId;
    return wishlist.some((item) => item.id === targetId);
  };

  const applyToggleWishlist = async (rawItem, explicitType) => {
    const entry = normalizeWishlistEntry(rawItem, explicitType);
    if (!entry.id) return false;

    const exists = wishlist.some((item) => item.id === entry.id);
    const nextList = exists
      ? wishlist.filter((item) => item.id !== entry.id)
      : [...wishlist, entry];

    await persist(nextList);

    // If a college is removed from wishlist, also remove from college compare list
    if (exists && entry.itemType === 'college' && entry.collegeId) {
      setCompareCollegeIds((prev) =>
        prev.filter((cid) => cid !== entry.collegeId)
      );
    }

    await syncWishlistToBackend(entry, exists ? 'remove' : 'add');
    return !exists;
  };

  // Intercepts guest heart clicks for both colleges and courses
  const handleHeartPress = async (rawItem, explicitType) => {
    const entry = normalizeWishlistEntry(rawItem, explicitType);
    if (!entry.id) return { requiresAuth: false, added: false };

    if (!isAuthenticated) {
      setPendingWishlistAction({
        itemType: entry.itemType,
        item: entry,
      });
      setAuthPromptVisible(true);
      return { requiresAuth: true, added: false };
    }

    const added = await applyToggleWishlist(entry, entry.itemType);
    return { requiresAuth: false, added };
  };

  // Call right after student completes registration or sign-in
  const commitPendingWishlistItem = async () => {
    if (!pendingWishlistAction?.item) return null;
    const { item, itemType } = pendingWishlistAction;
    const entry = normalizeWishlistEntry(item, itemType);

    if (!wishlist.some((existing) => existing.id === entry.id)) {
      await persist([...wishlist, entry]);
      await syncWishlistToBackend(entry, 'add');
    }

    setPendingWishlistAction(null);
    setAuthPromptVisible(false);
    return entry;
  };

  const clearPendingWishlistAction = () => {
    setPendingWishlistAction(null);
    setAuthPromptVisible(false);
  };

  const removeWishlistItem = async (itemOrId, explicitType) => {
    const targetId =
      typeof itemOrId === 'object' ? getEntryId(itemOrId, explicitType) : itemOrId;
    const removedItem = wishlist.find((item) => item.id === targetId);
    const nextList = wishlist.filter((item) => item.id !== targetId);
    await persist(nextList);

    if (removedItem?.itemType === 'college' && removedItem?.collegeId) {
      setCompareCollegeIds((prev) =>
        prev.filter((cid) => cid !== removedItem.collegeId)
      );
    }

    if (removedItem) {
      await syncWishlistToBackend(removedItem, 'remove');
    }
  };

  // Compare is strictly for colleges — never allowed for courses
  const toggleCompareCollege = (itemOrCollegeId) => {
    const collegeId =
      typeof itemOrCollegeId === 'object'
        ? itemOrCollegeId?.itemType === 'course'
          ? null
          : itemOrCollegeId?.collegeId || itemOrCollegeId?.id
        : itemOrCollegeId;

    if (!collegeId) return;

    const targetItem = wishlist.find(
      (w) => w.collegeId === collegeId && w.itemType === 'college'
    );
    if (!targetItem) return;

    setCompareCollegeIds((prev) => {
      if (prev.includes(collegeId)) {
        return prev.filter((id) => id !== collegeId);
      }
      if (prev.length >= MAX_COMPARE_COLLEGES) {
        return prev;
      }
      return [...prev, collegeId];
    });
  };

  const isSelectedForCompare = (collegeId) =>
    Boolean(collegeId) && compareCollegeIds.includes(collegeId);

  const clearCompareColleges = () => setCompareCollegeIds([]);

  const collegeWishlistItems = wishlist.filter((item) => item.itemType === 'college');
  const courseWishlistItems = wishlist.filter((item) => item.itemType === 'course');

  return (
    <MobileWishlistContext.Provider
      value={{
        wishlist,
        collegeWishlistItems,
        courseWishlistItems,
        wishlistCount: wishlist.length,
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
        isSelectedForCompare,
        toggleCompareCollege,
        clearCompareColleges,
      }}
    >
      {children}
    </MobileWishlistContext.Provider>
  );
}

export function useMobileWishlist() {
  const ctx = useContext(MobileWishlistContext);
  if (!ctx) {
    throw new Error('useMobileWishlist must be used inside MobileWishlistProvider');
  }
  return ctx;
}