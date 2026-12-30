import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useRef,
  useCallback,
} from 'react';
import { AppState } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  apiRequest,
  getAuthToken,
  removeAuthToken,
  setAuthTokens,
  USE_MOCK_AUTH,
} from '../services/mobileApiClient';
import {
  loginStudentAccount,
  registerStudentAccount,
  logoutStudentAccount,
  getCurrentStudentAccount,
} from '../services/authService';

const USER_STORAGE_KEY = 'admizan_mobile_user';
const STUDENT_DATA_STORAGE_KEYS = [
  'admizan_mobile_education_history',
  'admizan_mobile_academic_results',
  'admizan_mobile_documents',
];
const ALL_STORAGE_KEYS = [USER_STORAGE_KEY, ...STUDENT_DATA_STORAGE_KEYS];

const WARNING_AFTER_MS = 13 * 60 * 1000; // 13 minutes -> change to 15 * 1000 to test
const AUTO_LOGOUT_AFTER_MS = 15 * 60 * 1000; // 15 minutes -> change to 25 * 1000 to test
const ACTIVITY_SYNC_INTERVAL_MS = 2 * 60 * 1000; // Sync to backend at most every 2 min

const MobileAuthContext = createContext(null);

export function MobileAuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [showSessionWarning, setShowSessionWarning] = useState(false);
  const [isContinuingSession, setIsContinuingSession] = useState(false);
  const [sessionExpiredMessage, setSessionExpiredMessage] = useState('');

  const lastActivityRef = useRef(Date.now());
  const lastServerSyncRef = useRef(0);
  const inactivityIntervalRef = useRef(null);
  const isAuthenticated = Boolean(user);

  const clearLocalSession = useCallback(async (expiredMessage = '') => {
    if (inactivityIntervalRef.current) {
      clearInterval(inactivityIntervalRef.current);
      inactivityIntervalRef.current = null;
    }
    setShowSessionWarning(false);
    await removeAuthToken();
    await AsyncStorage.multiRemove(ALL_STORAGE_KEYS).catch(() => {});
    setUser(null);
    if (expiredMessage) {
      setSessionExpiredMessage(expiredMessage);
    }
  }, []);

  const startInactivityTimer = useCallback(() => {
    if (inactivityIntervalRef.current) {
      clearInterval(inactivityIntervalRef.current);
    }

    inactivityIntervalRef.current = setInterval(() => {
      const idleMs = Date.now() - lastActivityRef.current;

      if (idleMs >= AUTO_LOGOUT_AFTER_MS) {
        clearInterval(inactivityIntervalRef.current);
        inactivityIntervalRef.current = null;
        logoutStudentAccount().catch(() => {});
        clearLocalSession('Your session has expired. Please log in again.');
        return;
      }

      if (idleMs >= WARNING_AFTER_MS) {
        setShowSessionWarning(true);
      }
    }, 1000);
  }, [clearLocalSession]);

  const signOut = useCallback(async () => {
    try {
      await logoutStudentAccount();
    } catch {
      // Proceed with local cleanup even if network logout fails
    }
    await clearLocalSession('');
  }, [clearLocalSession]);

  const recordMeaningfulActivity = useCallback(() => {
    if (!isAuthenticated) return;
    const now = Date.now();
    lastActivityRef.current = now;
    setShowSessionWarning(false);

    if (
      !USE_MOCK_AUTH &&
      now - lastServerSyncRef.current >= ACTIVITY_SYNC_INTERVAL_MS
    ) {
      lastServerSyncRef.current = now;
      apiRequest('/auth/activity', { method: 'POST' }).catch(() => {
        // Keep session active locally on activity-sync failures
      });
    }
  }, [isAuthenticated]);

  const handleContinueSession = useCallback(async () => {
    const now = Date.now();
    lastActivityRef.current = now;
    lastServerSyncRef.current = now;
    setShowSessionWarning(false);
    startInactivityTimer(); // kills old interval & starts a fresh countdown

    setIsContinuingSession(true);
    try {
      if (!USE_MOCK_AUTH) {
        await apiRequest('/auth/activity', { method: 'POST' });
        lastServerSyncRef.current = Date.now();
      }
    } catch {
      // Ignore activity sync errors on continue
    } finally {
      setIsContinuingSession(false);
    }
  }, [startInactivityTimer]);

  // Restore session on app launch
  useEffect(() => {
    let isMounted = true;

    async function restoreSession() {
      try {
        const [token, savedUser] = await Promise.all([
          getAuthToken(),
          AsyncStorage.getItem(USER_STORAGE_KEY),
        ]);

        if (!token) {
          if (savedUser) {
            await AsyncStorage.multiRemove(ALL_STORAGE_KEYS);
          }
          return;
        }

        const parsedSavedUser = savedUser ? JSON.parse(savedUser) : null;
        if (isMounted && parsedSavedUser) {
          setUser(parsedSavedUser);
          lastActivityRef.current = Date.now();
        }

        if (typeof getCurrentStudentAccount === 'function') {
          const meResult = await getCurrentStudentAccount();
          const freshUser =
            meResult?.user || meResult?.data?.user || meResult?.data?.student;

          if (isMounted && freshUser) {
            const mergedUser = { ...parsedSavedUser, ...freshUser };
            await AsyncStorage.setItem(
              USER_STORAGE_KEY,
              JSON.stringify(mergedUser)
            );
            setUser(mergedUser);
            lastActivityRef.current = Date.now();
          }
        }
      } catch {
        await removeAuthToken();
        await AsyncStorage.multiRemove(ALL_STORAGE_KEYS);
        if (isMounted) setUser(null);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    }

    restoreSession();

    return () => {
      isMounted = false;
    };
  }, []);

  // 13-minute warning & 15-minute auto-logout check (also runs when returning from background)
  useEffect(() => {
    if (!isAuthenticated) {
      if (inactivityIntervalRef.current) {
        clearInterval(inactivityIntervalRef.current);
        inactivityIntervalRef.current = null;
      }
      setShowSessionWarning(false);
      return;
    }

    startInactivityTimer();

    const appStateSub = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') {
        const idleMs = Date.now() - lastActivityRef.current;
        if (idleMs >= AUTO_LOGOUT_AFTER_MS) {
          logoutStudentAccount().catch(() => {});
          clearLocalSession('Your session has expired. Please log in again.');
        } else if (idleMs >= WARNING_AFTER_MS) {
          setShowSessionWarning(true);
        } else {
          startInactivityTimer();
        }
      }
    });

    return () => {
      if (inactivityIntervalRef.current) {
        clearInterval(inactivityIntervalRef.current);
        inactivityIntervalRef.current = null;
      }
      appStateSub.remove();
    };
  }, [isAuthenticated, startInactivityTimer, clearLocalSession]);

  const signIn = async ({ mobileNumber, mobileCountry = 'IN', password }) => {
    const result = await loginStudentAccount({
      mobileNumber,
      mobileCountry,
      password,
    });

    const accessToken =
      result?.accessToken || result?.token || result?.data?.accessToken;
    const refreshToken =
      result?.refreshToken || result?.data?.refreshToken;

    if (accessToken && typeof setAuthTokens === 'function') {
      await setAuthTokens({ accessToken, refreshToken });
    }

    await AsyncStorage.multiRemove(STUDENT_DATA_STORAGE_KEYS);

    const serverUser =
      result?.user || result?.data?.user || result?.data?.student || {};
    const serverStudent = result?.student || result?.data?.student || {};

    const resolvedStudentId =
      serverUser?.studentIdDisplay ||
      serverUser?.studentId ||
      serverStudent?.studentIdDisplay ||
      serverStudent?.studentId ||
      result?.studentIdDisplay ||
      result?.studentId ||
      '';

    const resolvedStudentProfileId =
      result?.studentProfileId ||
      serverStudent?.id ||
      serverStudent?._id ||
      serverUser?.studentProfileId ||
      '';

    const cleanPassword = String(password || '').trim();

    const profile = {
      mobileNumber: String(mobileNumber || '').trim(),
      mobileCountry: mobileCountry || 'IN',
      ...serverUser,
      ...(resolvedStudentId
        ? {
            studentId: resolvedStudentId,
            studentIdDisplay: resolvedStudentId,
          }
        : {}),
      ...(resolvedStudentProfileId
        ? { studentProfileId: String(resolvedStudentProfileId) }
        : {}),
      ...(cleanPassword
        ? {
            password: cleanPassword,
            studentIdPassword: cleanPassword,
          }
        : {}),
    };

    const now = Date.now();
    lastActivityRef.current = now;
    lastServerSyncRef.current = now;
    setSessionExpiredMessage('');
    await AsyncStorage.setItem(USER_STORAGE_KEY, JSON.stringify(profile));
    setUser(profile);
    return result;
  };

  const completeRegistration = async (formData) => {
    const result = await registerStudentAccount(formData);

    const accessToken =
      result?.accessToken || result?.token || result?.data?.accessToken;
    const refreshToken =
      result?.refreshToken || result?.data?.refreshToken;

    if (accessToken && typeof setAuthTokens === 'function') {
      await setAuthTokens({ accessToken, refreshToken });
    }

    await AsyncStorage.multiRemove(STUDENT_DATA_STORAGE_KEYS);

    const serverUser =
      result?.user || result?.data?.user || result?.data?.student || {};
    const serverStudent = result?.student || result?.data?.student || {};

    const resolvedStudentId =
      serverUser?.studentIdDisplay ||
      serverUser?.studentId ||
      serverStudent?.studentIdDisplay ||
      serverStudent?.studentId ||
      result?.studentIdDisplay ||
      result?.studentId ||
      result?.data?.studentId ||
      '';

    const resolvedStudentProfileId =
      result?.studentProfileId ||
      serverStudent?.id ||
      serverStudent?._id ||
      serverUser?.studentProfileId ||
      '';

    const cleanPassword = String(
      formData?.password ||
        serverUser?.password ||
        serverUser?.studentIdPassword ||
        ''
    ).trim();

    const profile = {
      ...formData,
      ...serverUser,
      ...(resolvedStudentId
        ? {
            studentId: resolvedStudentId,
            studentIdDisplay: resolvedStudentId,
          }
        : {}),
      ...(resolvedStudentProfileId
        ? { studentProfileId: String(resolvedStudentProfileId) }
        : {}),
      fullName: serverUser?.fullName || formData.fullName,
      email: serverUser?.email || formData.email,
      dateOfBirth:
        serverUser?.dateOfBirth || serverUser?.dob || formData.dateOfBirth,
      parentRelationship:
        serverUser?.parentRelationship || formData.parentRelationship,
      gender: serverUser?.gender || formData.gender,
      community:
        serverUser?.community ||
        serverUser?.casteCommunity ||
        formData.community,
      bloodGroup: serverUser?.bloodGroup || formData.bloodGroup,
      motherTongue: serverUser?.motherTongue || formData.motherTongue,
      religion: serverUser?.religion || formData.religion,
      caste: serverUser?.caste || formData.caste,
      currentAddress: serverUser?.currentAddress || formData.currentAddress,
      permanentAddress:
        serverUser?.permanentAddress || formData.permanentAddress,
      ...(cleanPassword
        ? {
            password: cleanPassword,
            studentIdPassword: cleanPassword,
          }
        : {}),
    };

    const now = Date.now();
    lastActivityRef.current = now;
    lastServerSyncRef.current = now;
    setSessionExpiredMessage('');
    await AsyncStorage.setItem(USER_STORAGE_KEY, JSON.stringify(profile));
    setUser(profile);
    return result;
  };

  return (
    <MobileAuthContext.Provider
      value={{
        user,
        setUser,
        isAuthenticated,
        isLoading,
        showSessionWarning,
        isContinuingSession,
        sessionExpiredMessage,
        clearSessionExpiredMessage: () => setSessionExpiredMessage(''),
        recordMeaningfulActivity,
        handleContinueSession,
        signIn,
        signInWithMobile: signIn,
        completeRegistration,
        signOut,
        logout: signOut,
      }}
    >
      {children}
    </MobileAuthContext.Provider>
  );
}

export function useMobileAuth() {
  const ctx = useContext(MobileAuthContext);
  if (!ctx) {
    throw new Error('useMobileAuth must be used inside MobileAuthProvider');
  }
  return ctx;
}