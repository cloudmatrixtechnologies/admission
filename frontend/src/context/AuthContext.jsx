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

const WARNING_AFTER_MS = 13 * 60 * 1000; // ~13 minutes of inactivity (Students/Parents)
const LOGOUT_AFTER_MS = 15 * 60 * 1000; // 15 minutes of inactivity (Students/Parents)
const ACTIVITY_THROTTLE_MS = 30 * 1000; // Avoid spamming /api/auth/activity
const ACTIVITY_SYNC_KEY = "admizan_last_activity_at";
const DUMMY_USER_KEY = "admizan_dummy_user";

const ADMIN_ROLES = [
  "superAdmin",
  "managerAdmin",
  "telecaller",
  "collegeAdmin",
  "collegeStaff",
  "consultationAdmin",
  "consultationStaff",
];

function isAdminRole(role) {
  if (!role || typeof role !== "string") return false;
  const normalized = role.replace(/[\s_-]+/g, "").toLowerCase();
  return ADMIN_ROLES.some(
    (r) => r.replace(/[\s_-]+/g, "").toLowerCase() === normalized
  );
}

// Calculate the next 3:00 AM IST logout timestamp for Admin portals
function getNextThreeAmIst(now = new Date()) {
  const istOffsetMs = 5.5 * 60 * 60 * 1000;
  const istTime = new Date(now.getTime() + istOffsetMs);

  istTime.setUTCHours(3, 0, 0, 0);

  if (istTime.getTime() <= now.getTime() + istOffsetMs) {
    istTime.setUTCDate(istTime.getUTCDate() + 1);
  }

  return istTime.getTime() - istOffsetMs;
}

const STUDENT_STORAGE_KEYS = [
  "admizan_student_profile",
  "admizan_student_session",
  "admizan_student_applications",
  "admizan_admin_session",
  "admizan_auth_user_v1",
  "adminUser",
  "authUser",
  "currentUser",
  "user",
  DUMMY_USER_KEY,
  "auth_token",
  "token",
  "user_role",
  "studentIdDisplay",
  "admizan_user",
  ACTIVITY_SYNC_KEY,
];

function getStoredDummyUser() {
  try {
    const raw = localStorage.getItem(DUMMY_USER_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && parsed.isDummy ? parsed : null;
  } catch {
    return null;
  }
}

function clearAllSessionData() {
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
  const [user, setUserState] = useState(() => getStoredDummyUser());
  const [loadingAuth, setLoadingAuth] = useState(() => !getStoredDummyUser());
  const [showSessionWarning, setShowSessionWarning] = useState(false);
  const [isContinuingSession, setIsContinuingSession] = useState(false);
  const [sessionExpiredMessage, setSessionExpiredMessage] = useState("");

  const lastActivityRef = useRef(Date.now());
  const lastServerSyncRef = useRef(0);
  const userRef = useRef(user);

  useEffect(() => {
    userRef.current = user;
  }, [user]);

  const setUser = useCallback((nextUser) => {
    setUserState((prev) => {
      const resolved = typeof nextUser === "function" ? nextUser(prev) : nextUser;
      userRef.current = resolved;
      try {
        if (resolved?.isDummy) {
          localStorage.setItem(DUMMY_USER_KEY, JSON.stringify(resolved));
        } else {
          localStorage.removeItem(DUMMY_USER_KEY);
        }
      } catch {
        // Ignore storage errors
      }
      return resolved;
    });
  }, []);

  const isAuthenticated = Boolean(user);

  const clearSessionState = useCallback(
    (expiredMsg = "") => {
      markSessionActive(false);
      setUser(null);
      setShowSessionWarning(false);
      if (expiredMsg) {
        setSessionExpiredMessage(expiredMsg);
      }
    },
    [setUser]
  );

  const handleLogout = useCallback(async () => {
    try {
      if (!userRef.current?.isDummy) {
        await logoutSession();
      }
    } catch {
      // Clear local auth state even if backend request fails
    } finally {
      clearAllSessionData();
      setSessionExpiredMessage("");
      clearSessionState("");
    }
  }, [clearSessionState]);

  // Listen for backend PASSWORD_CHANGE_REQUIRED (403) and force-open the modal
  useEffect(() => {
    const handlePasswordChangeRequired = () => {
      setUser((prev) =>
        prev && !prev.mustChangePassword
          ? { ...prev, mustChangePassword: true }
          : prev
      );
    };

    window.addEventListener(
      "admizan-password-change-required",
      handlePasswordChangeRequired
    );
    return () =>
      window.removeEventListener(
        "admizan-password-change-required",
        handlePasswordChangeRequired
      );
  }, [setUser]);

  // Only show "session expired" for Students & Parents, NOT for Admin panels
  useEffect(() => {
    setSessionExpiredHandler(() => {
      if (isAdminRole(userRef.current?.role)) {
        return;
      }
      clearSessionState("Your session has expired. Please log in again.");
    });
  }, [clearSessionState]);

  // Hydrate authenticated user from HttpOnly cookie session on startup
  useEffect(() => {
    let active = true;

    const dummyUser = getStoredDummyUser();
    if (dummyUser) {
      setUserState(dummyUser);
      setLoadingAuth(false);
      return;
    }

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
          lastActivityRef.current = Date.now();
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
  }, [setUser]);

  const syncServerActivity = useCallback(
    async ({ force = false } = {}) => {
      if (!isAuthenticated || user?.isDummy || isAdminRole(user?.role)) return;
      const now = Date.now();
      if (!force && now - lastServerSyncRef.current < ACTIVITY_THROTTLE_MS) {
        return;
      }

      lastServerSyncRef.current = now;
      try {
        await sendSessionActivity();
      } catch (err) {
        if (err?.status === 401) {
          clearSessionState("Your session has expired. Please log in again.");
        }
      }
    },
    [isAuthenticated, user, clearSessionState]
  );

  const recordMeaningfulActivity = useCallback(
    ({ notifyBackend = true } = {}) => {
      if (!isAuthenticated || isAdminRole(user?.role)) return;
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
    [isAuthenticated, user, syncServerActivity]
  );

  const handleContinueSession = useCallback(async () => {
    if (isAdminRole(user?.role)) {
      setShowSessionWarning(false);
      return;
    }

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
      if (!user?.isDummy) {
        await sendSessionActivity();
      }
      setShowSessionWarning(false);
    } catch (err) {
      if (err?.status === 401) {
        clearSessionState("Your session has expired. Please log in again.");
      } else {
        setShowSessionWarning(false);
      }
    } finally {
      setIsContinuingSession(false);
    }
  }, [user, clearSessionState]);

  // Sync activity across multiple open browser tabs (Students/Parents only)
  useEffect(() => {
    if (!isAuthenticated || isAdminRole(user?.role)) {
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
  }, [isAuthenticated, user]);

  // 1. Students & Parents: 13-min inactivity warning + 15-min automatic logout
  useEffect(() => {
    if (!isAuthenticated || !user || isAdminRole(user.role)) {
      return;
    }

    lastActivityRef.current = Date.now();
    setShowSessionWarning(false);

    const timer = setInterval(async () => {
      const inactiveMs = Date.now() - lastActivityRef.current;

      if (inactiveMs >= LOGOUT_AFTER_MS) {
        clearInterval(timer);
        await handleLogout();
        setSessionExpiredMessage(
          "Your session expired due to 15 minutes of inactivity. Please log in again."
        );
        return;
      }

      if (inactiveMs >= WARNING_AFTER_MS) {
        setShowSessionWarning(true);
      }
    }, 10 * 1000);

    return () => clearInterval(timer);
  }, [isAuthenticated, user, handleLogout]);

  // 2. Admin Portals (All Admin & Staff Roles): ONLY daily logout at 3:00 AM IST
  useEffect(() => {
    if (!isAuthenticated || !user || !isAdminRole(user.role)) {
      return;
    }

    const logoutTime = getNextThreeAmIst();
    const remainingTime = Math.max(0, logoutTime - Date.now());

    const timer = setTimeout(async () => {
      await handleLogout();
      window.location.replace("/login");
    }, remainingTime);

    return () => clearTimeout(timer);
  }, [isAuthenticated, user, handleLogout]);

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