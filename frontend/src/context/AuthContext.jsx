import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useRef,
  useCallback,
} from "react";
import {
  fetchCurrentUser,
  sendSessionActivity,
  logoutSession,
  setSessionExpiredHandler,
  hasSessionMarker,
  markSessionActive,
} from "../services/authService";

const WARNING_AFTER_MS = 13 * 60 * 1000; // 13 minutes: show warning
const AUTO_LOGOUT_AFTER_MS = 15 * 60 * 1000; // 15 minutes: auto-logout if still inactive
const ACTIVITY_THROTTLE_MS = 30 * 1000; // Avoid spamming /api/auth/activity
const ACTIVITY_SYNC_KEY = "admizan_last_activity_at";

const STUDENT_STORAGE_KEYS = [
  "admizan_student_profile",
  "admizan_student_session",
  "admizan_student_applications",
  "auth_token",
  "token",
  "user_role",
  "studentIdDisplay",
  "admizan_user",
  ACTIVITY_SYNC_KEY,
];

function clearStudentStoredData() {
  try {
    STUDENT_STORAGE_KEYS.forEach((key) => localStorage.removeItem(key));
    sessionStorage.removeItem("pendingWishlistCollege");
    window.dispatchEvent(new Event("admizan-session-updated"));
    window.dispatchEvent(new Event("admizan-applications-updated"));
  } catch {
    // Ignore storage errors
  }
}

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loadingAuth, setLoadingAuth] = useState(true);
  const [showSessionWarning, setShowSessionWarning] = useState(false);
  const [isContinuingSession, setIsContinuingSession] = useState(false);
  const [sessionExpiredMessage, setSessionExpiredMessage] = useState("");

  const lastActivityRef = useRef(Date.now());
  const lastServerSyncRef = useRef(0);

  const isAuthenticated = Boolean(user);

  const clearSessionState = useCallback((expiredMsg = "") => {
    markSessionActive(false);
    setUser(null);
    setShowSessionWarning(false);
    if (expiredMsg) {
      setSessionExpiredMessage(expiredMsg);
    }
  }, []);

  const handleLogout = useCallback(async () => {
    try {
      await logoutSession();
    } catch {
      // Clear local auth state even if network request fails
    } finally {
      clearStudentStoredData();
      setSessionExpiredMessage("");
      clearSessionState("");
    }
  }, [clearSessionState]);

  useEffect(() => {
    setSessionExpiredHandler(() => {
      clearSessionState("Your session has expired. Please log in again.");
    });
  }, [clearSessionState]);

  // Hydrate authenticated user from HttpOnly cookie session on startup
  useEffect(() => {
    let active = true;
    (async () => {
      if (!hasSessionMarker()) {
        if (active) {
          setUser(null);
          setLoadingAuth(false);
        }
        return;
      }

      try {
        const res = await fetchCurrentUser();
        if (active) {
          const resolvedUser =
            res?.data?.user || res?.user || res?.data || null;
          setUser(resolvedUser);
        }
      } catch {
        if (active) {
          markSessionActive(false);
          setUser(null);
        }
      } finally {
        if (active) {
          setLoadingAuth(false);
        }
      }
    })();

    return () => {
      active = false;
    };
  }, []);

  const syncServerActivity = useCallback(
    async ({ force = false } = {}) => {
      if (!isAuthenticated) return;
      const now = Date.now();
      if (!force && now - lastServerSyncRef.current < ACTIVITY_THROTTLE_MS) {
        return;
      }

      lastServerSyncRef.current = now;
      try {
        await sendSessionActivity();
      } catch (err) {
        if (err?.status !== 401) {
          clearSessionState("Your session has expired. Please log in again.");
        }
      }
    },
    [isAuthenticated, clearSessionState]
  );

  const recordMeaningfulActivity = useCallback(
    ({ notifyBackend = true } = {}) => {
      if (!isAuthenticated) return;
      const now = Date.now();
      lastActivityRef.current = now;
      setShowSessionWarning(false);

      try {
        localStorage.setItem(ACTIVITY_SYNC_KEY, String(now));
      } catch {
        // Ignore storage errors
      }

      if (notifyBackend) {
        syncServerActivity({ force: false });
      }
    },
    [isAuthenticated, syncServerActivity]
  );

  const handleContinueSession = useCallback(async () => {
    setIsContinuingSession(true);
    try {
      const now = Date.now();
      lastActivityRef.current = now;
      lastServerSyncRef.current = now;
      try {
        localStorage.setItem(ACTIVITY_SYNC_KEY, String(now));
      } catch {
        // Ignore storage errors
      }
      await sendSessionActivity();
      setShowSessionWarning(false);
    } catch {
      clearSessionState("Your session has expired. Please log in again.");
    } finally {
      setIsContinuingSession(false);
    }
  }, [clearSessionState]);

  // Sync activity across multiple open browser tabs
  useEffect(() => {
    if (!isAuthenticated) {
      setShowSessionWarning(false);
      return;
    }

    const onStorage = (event) => {
      if (event.key === ACTIVITY_SYNC_KEY && event.newValue) {
        const parsed = Number(event.newValue);
        if (!Number.isNaN(parsed) && parsed > lastActivityRef.current) {
          lastActivityRef.current = parsed;
          setShowSessionWarning(false);
        }
      }
    };

    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [isAuthenticated]);

  // Trigger 13-minute inactivity warning and 15-minute auto-logout
  useEffect(() => {
    if (!isAuthenticated) return;

    const timer = setInterval(() => {
      const idleMs = Date.now() - lastActivityRef.current;

      if (idleMs >= AUTO_LOGOUT_AFTER_MS) {
        clearStudentStoredData();
        logoutSession().catch(() => {});
        clearSessionState("Your session has expired. Please log in again.");
        return;
      }

      if (idleMs >= WARNING_AFTER_MS) {
        setShowSessionWarning(true);
      }
    }, 10 * 1000);

    return () => clearInterval(timer);
  }, [isAuthenticated, clearSessionState]);

  return (
    <AuthContext.Provider
      value={{
        user,
        setUser,
        isAuthenticated,
        loadingAuth,
        showSessionWarning,
        isContinuingSession,
        sessionExpiredMessage,
        clearSessionExpiredMessage: () => setSessionExpiredMessage(""),
        recordMeaningfulActivity,
        handleContinueSession,
        handleLogout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}