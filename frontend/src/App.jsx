// src/App.jsx
import { useState, useEffect, useRef } from 'react';
import { BrowserRouter as Router, Routes, Route, useNavigate } from 'react-router-dom';

// Session Context & Warning Modal
import { AuthProvider, useAuth } from './context/AuthContext';
import SessionWarningModal from './components/auth/SessionWarningModal';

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
import CollegeAdminDashboard from './pages/collegeAdmin/CollegeAdminDashboard';
import ConsultationDashboard from './pages/consultation/ConsultationDashboard';

// ==========================================
// Role Wrappers with Router Logout Handlers
// ==========================================
function SuperAdminWrapper() {
  const navigate = useNavigate();
  return <SuperAdminDashboard onLogout={() => navigate('/login')} />;
}

function ManagerAdminWrapper() {
  const navigate = useNavigate();
  return <ManagerDashboard onLogout={() => navigate('/login')} />;
}

function TelecallerWrapper() {
  const navigate = useNavigate();
  return <TelecallerDashboard onLogout={() => navigate('/login')} />;
}

function CollegeAdminWrapper() {
  const navigate = useNavigate();
  return <CollegeAdminDashboard onLogout={() => navigate('/login')} />;
}

function ConsultationAdminWrapper() {
  const navigate = useNavigate();
  return <ConsultationDashboard onLogout={() => navigate('/login')} />;
}

function SessionWarningOverlay() {
  const {
    showSessionWarning,
    isContinuingSession,
    handleContinueSession,
    handleLogout,
  } = useAuth();

  return (
    <SessionWarningModal
      isOpen={showSessionWarning}
      isContinuing={isContinuingSession}
      onContinue={handleContinueSession}
      onLogout={handleLogout}
    />
  );
}

function SessionRedirectBridge() {
  const navigate = useNavigate();
  const { isAuthenticated, sessionExpiredMessage } = useAuth();
  const wasAuthenticatedRef = useRef(isAuthenticated);

  useEffect(() => {
    const expiredOrLoggedOut =
      Boolean(sessionExpiredMessage) ||
      (wasAuthenticatedRef.current && !isAuthenticated);

    if (expiredOrLoggedOut) {
      navigate('/', { replace: true });
    }

    wasAuthenticatedRef.current = isAuthenticated;
  }, [isAuthenticated, sessionExpiredMessage, navigate]);

  return null;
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
              <div className="app-shell">
                <Navbar wishlistCount={wishlistCount} />
                <main className="main-content">
                  <StudentProfilePage wishlistCount={wishlistCount} />
                </main>
                <Footer />
              </div>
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