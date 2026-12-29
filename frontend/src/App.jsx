// src/App.jsx
import { useState, useEffect, useRef } from 'react';
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
  useNavigate,
  useLocation,
} from 'react-router-dom';

// Session Context & Warning Modal
import { AuthProvider, useAuth } from './context/AuthContext';
import SessionWarningModal from './components/auth/SessionWarningModal';
import ForcePasswordChangeGate from './components/auth/ForcePasswordChangeGate';

// 1. Prabhu: Student Public Website Components
import Navbar from './components/common/Navbar';
import Footer from './components/common/Footer';
import HomePage from './pages/HomePage';
import CollegesPage from './pages/CollegesPage';
import CoursesPage from './pages/CoursesPage';
import AboutPage from './pages/AboutPage';
import ContactPage from './pages/ContactPage';
import CollegeDetailsPage from './pages/CollegeDetailsPage';
import CollegeCoursesPage from './pages/CollegeCoursesPage';
import WishlistPage from './pages/WishlistPage';
import StudentSignInPage from './pages/auth/StudentSignInPage';
import StudentProfilePage from './pages/StudentProfilePage';

// 2. Dhanush: Admin Auth Components
import AdminLoginPage from './pages/auth/AdminLoginPage';
import ForgotPasswordPage from './pages/auth/ForgotPasswordPage';

// 3. Dhanush: Admin Dashboards & Role Pages
import SuperAdminDashboard from './pages/superadmin/SuperAdminDashboard';
import ManagerDashboard from './pages/manager/ManagerDashboard';
import TelecallerDashboard from './pages/telecaller/TelecallerDashboard';
import CollegeAdminDashboard from './pages/collegeadmin/CollegeAdminDashboard';
import ConsultationDashboard from './pages/consultation/ConsultationDashboard';

const ADMIN_ROLES = new Set([
  'superadmin',
  'manageradmin',
  'telecaller',
  'collegeadmin',
  'consultationadmin',
]);

const ADMIN_PATH_PREFIXES = [
  '/superadmin',
  '/admin',
  '/manager',
  '/telecaller',
  '/collegeadmin',
  '/consultation',
];

const USER_STORAGE_KEYS = [
  'admizan_auth_user_v1',
  'adminUser',
  'authUser',
  'currentUser',
  'user',
];

function normalizeRole(role) {
  return typeof role === 'string'
    ? role.replace(/[\s_-]+/g, '').toLowerCase()
    : '';
}

function isAdminPath(pathname = '') {
  return ADMIN_PATH_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}

function readCachedUser() {
  for (const key of USER_STORAGE_KEYS) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) continue;
      const parsed = JSON.parse(raw);
      const candidate = parsed?.user || parsed;
      if (candidate && typeof candidate === 'object' && candidate.role) {
        return candidate;
      }
    } catch {
      // Ignore malformed storage entries
    }
  }
  return null;
}

function clearCachedUser() {
  for (const key of USER_STORAGE_KEYS) {
    try {
      localStorage.removeItem(key);
    } catch {
      // Ignore storage errors
    }
  }
}

// ==========================================
// Protected Wrapper for Admin Portals
// ==========================================
function ProtectedAdminRoute({ children, allowedRoles = [] }) {
  const navigate = useNavigate();
  const { user, setUser, handleLogout, isAuthenticated, loadingAuth } = useAuth();

  if (loadingAuth) {
    return (
      <div style={{ padding: '40px', textAlign: 'center', fontWeight: 600 }}>
        Checking session...
      </div>
    );
  }

  const activeUser = user || readCachedUser();
  const roleKey = normalizeRole(activeUser?.role);
  const hasValidSession =
    isAuthenticated || Boolean(activeUser?.isDummy) || ADMIN_ROLES.has(roleKey);

  if (!hasValidSession || !ADMIN_ROLES.has(roleKey)) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles.length > 0 && !allowedRoles.includes(roleKey)) {
    return <Navigate to="/login" replace />;
  }

  const onForceLogout = async () => {
    if (typeof handleLogout === 'function') {
      await handleLogout();
    }
    clearCachedUser();
    navigate('/login', { replace: true });
  };

  return (
    <ForcePasswordChangeGate
      user={activeUser}
      onLogout={onForceLogout}
      onPasswordChanged={() => {
        if (typeof setUser === 'function') {
          setUser((prev) => (prev ? { ...prev, mustChangePassword: false } : prev));
        }
        try {
          const cached = readCachedUser();
          if (cached) {
            localStorage.setItem(
              'admizan_auth_user_v1',
              JSON.stringify({ ...cached, mustChangePassword: false })
            );
          }
        } catch {
          // Ignore storage errors
        }
      }}
    >
      {children}
    </ForcePasswordChangeGate>
  );
}

function ProtectedStudentRoute({ children }) {
  const { user, isAuthenticated, loadingAuth } = useAuth();

  if (loadingAuth) {
    return (
      <div style={{ padding: '40px', textAlign: 'center', fontWeight: 600 }}>
        Checking session...
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return <Navigate to="/" replace />;
  }

  return children;
}

// ==========================================
// Role Wrappers with Full Session Logout
// ==========================================
function SuperAdminWrapper() {
  const navigate = useNavigate();
  const { handleLogout } = useAuth();
  const onLogout = async () => {
    await handleLogout();
    clearCachedUser();
    navigate('/login', { replace: true });
  };
  return (
    <ProtectedAdminRoute allowedRoles={['superadmin']}>
      <SuperAdminDashboard onLogout={onLogout} />
    </ProtectedAdminRoute>
  );
}

function ManagerAdminWrapper() {
  const navigate = useNavigate();
  const { handleLogout } = useAuth();
  const onLogout = async () => {
    await handleLogout();
    clearCachedUser();
    navigate('/login', { replace: true });
  };
  return (
    <ProtectedAdminRoute allowedRoles={['manageradmin']}>
      <ManagerDashboard onLogout={onLogout} />
    </ProtectedAdminRoute>
  );
}

function TelecallerWrapper() {
  const navigate = useNavigate();
  const { handleLogout } = useAuth();
  const onLogout = async () => {
    await handleLogout();
    clearCachedUser();
    navigate('/login', { replace: true });
  };
  return (
    <ProtectedAdminRoute allowedRoles={['telecaller']}>
      <TelecallerDashboard onLogout={onLogout} />
    </ProtectedAdminRoute>
  );
}

function CollegeAdminWrapper() {
  const navigate = useNavigate();
  const { handleLogout } = useAuth();
  const onLogout = async () => {
    await handleLogout();
    clearCachedUser();
    navigate('/login', { replace: true });
  };
  return (
    <ProtectedAdminRoute allowedRoles={['collegeadmin']}>
      <CollegeAdminDashboard onLogout={onLogout} />
    </ProtectedAdminRoute>
  );
}

function ConsultationAdminWrapper() {
  const navigate = useNavigate();
  const { handleLogout } = useAuth();
  const onLogout = async () => {
    await handleLogout();
    clearCachedUser();
    navigate('/login', { replace: true });
  };
  return (
    <ProtectedAdminRoute allowedRoles={['consultationadmin']}>
      <ConsultationDashboard onLogout={onLogout} />
    </ProtectedAdminRoute>
  );
}

// ==========================================
// Unified Redirect Bridge (Student -> '/' | Admin -> '/login')
// ==========================================
function SessionRedirectBridge() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, isAuthenticated, loadingAuth, sessionExpiredMessage } = useAuth();

  const effectiveUser = user || readCachedUser();
  const currentlyActive =
    isAuthenticated ||
    Boolean(effectiveUser?.isDummy) ||
    Boolean(effectiveUser?.role);

  const hasInitializedRef = useRef(false);
  const wasAuthenticatedRef = useRef(false);
  const lastRoleRef = useRef(normalizeRole(effectiveUser?.role));

  useEffect(() => {
    if (effectiveUser?.role) {
      lastRoleRef.current = normalizeRole(effectiveUser.role);
      try {
        localStorage.setItem('admizan_auth_user_v1', JSON.stringify(effectiveUser));
      } catch {
        // Ignore storage errors
      }
    }
  }, [effectiveUser]);

  useEffect(() => {
    if (loadingAuth) return;

    if (!hasInitializedRef.current) {
      hasInitializedRef.current = true;
      wasAuthenticatedRef.current = currentlyActive;
      return;
    }

    const expiredOrLoggedOut =
      Boolean(sessionExpiredMessage) ||
      (wasAuthenticatedRef.current && !currentlyActive);

    if (expiredOrLoggedOut && !currentlyActive) {
      clearCachedUser();
      const onAdminSide =
        isAdminPath(location.pathname) || ADMIN_ROLES.has(lastRoleRef.current);

      if (onAdminSide) {
        if (
          location.pathname !== '/login' &&
          location.pathname !== '/admin/login'
        ) {
          navigate('/login', { replace: true });
        }
      } else if (
        location.pathname !== '/' &&
        location.pathname !== '/student/login'
      ) {
        navigate('/', { replace: true });
      }
    }

    wasAuthenticatedRef.current = currentlyActive;
  }, [
    loadingAuth,
    isAuthenticated,
    currentlyActive,
    sessionExpiredMessage,
    location.pathname,
    navigate,
  ]);

  return null;
}

function SessionWarningOverlay() {
  const navigate = useNavigate();
  const {
    showSessionWarning,
    isContinuingSession,
    handleContinueSession,
    handleLogout,
  } = useAuth();

  const onStudentLogout = async () => {
    await handleLogout();
    clearCachedUser();
    navigate('/', { replace: true });
  };

  return (
    <SessionWarningModal
      isOpen={showSessionWarning}
      isContinuing={isContinuingSession}
      onContinue={handleContinueSession}
      onLogout={onStudentLogout}
    />
  );
}

export default function App() {
  const [wishlistCount, setWishlistCount] = useState(0);

  return (
    <AuthProvider>
      <Router>
        <SessionRedirectBridge />
        <SessionWarningOverlay />
        <Routes>
          {/* ======================================================== */}
          {/* 1. Prabhu: Student Public Website Routes                 */}
          {/* ======================================================== */}
          <Route
            path="/"
            element={
              <div className="app-shell">
                <Navbar wishlistCount={wishlistCount} />
                <main className="main-content">
                  <HomePage onWishlistUpdate={setWishlistCount} />
                </main>
                <Footer />
              </div>
            }
          />

          <Route
            path="/colleges"
            element={
              <div className="app-shell">
                <Navbar wishlistCount={wishlistCount} />
                <main className="main-content">
                  <CollegesPage onWishlistUpdate={setWishlistCount} />
                </main>
                <Footer />
              </div>
            }
          />

          <Route
            path="/courses"
            element={
              <div className="app-shell">
                <Navbar wishlistCount={wishlistCount} />
                <main className="main-content">
                  <CoursesPage onWishlistUpdate={setWishlistCount} />
                </main>
                <Footer />
              </div>
            }
          />

          <Route
            path="/about"
            element={
              <div className="app-shell">
                <Navbar wishlistCount={wishlistCount} />
                <main className="main-content">
                  <AboutPage />
                </main>
                <Footer />
              </div>
            }
          />

          <Route
            path="/contact"
            element={
              <div className="app-shell">
                <Navbar wishlistCount={wishlistCount} />
                <main className="main-content">
                  <ContactPage />
                </main>
                <Footer />
              </div>
            }
          />

          <Route
            path="/colleges/:id"
            element={
              <div className="app-shell">
                <Navbar wishlistCount={wishlistCount} />
                <main className="main-content">
                  <CollegeDetailsPage onWishlistUpdate={setWishlistCount} />
                </main>
                <Footer />
              </div>
            }
          />

          <Route
            path="/colleges/:collegeId/courses"
            element={
              <div className="app-shell">
                <Navbar wishlistCount={wishlistCount} />
                <main className="main-content">
                  <CollegeCoursesPage />
                </main>
                <Footer />
              </div>
            }
          />

          <Route
            path="/student/login"
            element={
              <div className="app-shell">
                <Navbar wishlistCount={wishlistCount} />
                <main className="main-content">
                  <StudentSignInPage />
                </main>
                <Footer />
              </div>
            }
          />

          <Route
            path="/wishlist"
            element={
              <div className="app-shell">
                <Navbar wishlistCount={wishlistCount} />
                <main className="main-content">
                  <WishlistPage onWishlistUpdate={setWishlistCount} />
                </main>
                <Footer />
              </div>
            }
          />

          <Route
            path="/student/profile"
            element={
              <ProtectedStudentRoute>
                <div className="app-shell">
                  <Navbar wishlistCount={wishlistCount} />
                  <main className="main-content">
                    <StudentProfilePage wishlistCount={wishlistCount} />
                  </main>
                  <Footer />
                </div>
              </ProtectedStudentRoute>
            }
          />

          {/* ======================================================== */}
          {/* 2. Dhanush: Admin Authentication (Login & Recovery)      */}
          {/* ======================================================== */}
          <Route path="/login" element={<AdminLoginPage />} />
          <Route path="/admin/login" element={<AdminLoginPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />

          {/* ======================================================== */}
          {/* 3. Dhanush: Super Admin Portal Routes                    */}
          {/* ======================================================== */}
          <Route path="/superadmin" element={<SuperAdminWrapper />} />
          <Route path="/admin/superadmin" element={<SuperAdminWrapper />} />
          <Route path="/admin" element={<SuperAdminWrapper />} />
          <Route path="/superadmin/dashboard" element={<SuperAdminWrapper />} />

          {/* ======================================================== */}
          {/* 4. Dhanush: Manager Admin Portal Routes                  */}
          {/* ======================================================== */}
          <Route path="/manager" element={<ManagerAdminWrapper />} />
          <Route path="/admin/manager" element={<ManagerAdminWrapper />} />

          {/* ======================================================== */}
          {/* 5. Dhanush: Telecaller Portal Routes                     */}
          {/* ======================================================== */}
          <Route path="/telecaller" element={<TelecallerWrapper />} />
          <Route path="/telecaller/dashboard" element={<TelecallerWrapper />} />

          {/* ======================================================== */}
          {/* 6. Dhanush: College Admin Portal Routes                  */}
          {/* ======================================================== */}
          <Route path="/collegeadmin" element={<CollegeAdminWrapper />} />
          <Route path="/collegeadmin/dashboard" element={<CollegeAdminWrapper />} />

          {/* ======================================================== */}
          {/* 7. Dhanush: Consultation Admin Portal Routes             */}
          {/* ======================================================== */}
          <Route path="/consultation" element={<ConsultationAdminWrapper />} />
          <Route path="/consultation/dashboard" element={<ConsultationAdminWrapper />} />

          {/* Fallback route */}
          <Route path="*" element={<AdminLoginPage />} />
        </Routes>
      </Router>
    </AuthProvider>
  );
}