import { Routes, Route, Navigate, useLocation } from "react-router-dom";
import { Suspense, useEffect, lazy } from "react";
import { ErrorBoundary } from "./components/ErrorBoundary";
import { useAuth } from "./context/AuthContext.js";
import { AuthProvider } from "./context/AuthProvider.jsx";
import { CustomerAuthProvider } from "./context/CustomerAuthProvider.jsx";
import { PageLoader } from "./components/ui/Spinner";
import IosInstallPrompt from "./components/pwa/IosInstallPrompt";

// ── Chunk-retry wrapper ───────────────────────────────────────
const lazyWithRetry = (fn) =>
  lazy(() =>
    fn().catch((err) => {
      if (!sessionStorage.getItem("chunk_reload")) {
        sessionStorage.setItem("chunk_reload", "1");
        window.location.reload();
      }
      return Promise.reject(err);
    })
  );

// ── Public pages ──────────────────────────────────────────────
const HomePage       = lazyWithRetry(() => import("./pages/HomePage"));
const BookPage       = lazyWithRetry(() => import("./pages/BookPage"));
const PaymentResult  = lazyWithRetry(() => import("./pages/PaymentResult"));
const CustomerLogin = lazyWithRetry(() => import("./pages/CustomerLogin"));
const Taekwondo      = lazyWithRetry(() => import("./pages/Taekwondo"));
const BasketballPage = lazyWithRetry(() => import("./pages/BasketballPage"));
const PickleballPage = lazyWithRetry(() => import("./pages/PickleballPage"));
const Gallery        = lazyWithRetry(() => import("./pages/Gallery"));

// ── Admin pages ───────────────────────────────────────────────
const AdminLayout  = lazyWithRetry(() => import("./layouts/AdminLayout.jsx"));
const AdminLogin   = lazyWithRetry(() => import("./pages/admin/AdminLogin"));
const AdminRegister = lazyWithRetry(() => import("./pages/admin/AdminRegister"));
const Dashboard    = lazyWithRetry(() => import("./pages/admin/Dashboard"));
const Bookings     = lazyWithRetry(() => import("./pages/admin/Bookings"));
const Courts       = lazyWithRetry(() => import("./pages/admin/Courts"));
const TimeSlots    = lazyWithRetry(() => import("./pages/admin/TimeSlots"));
const AdminGallery = lazyWithRetry(() => import("./pages/admin/AdminGallery"));

// ── AdminGuard ────────────────────────────────────────────────
function AdminGuard({ children }) {
  const { admin, loading } = useAuth();
  if (loading) return <PageLoader />;
  if (!admin) return <Navigate to="/admin/login" replace />;
  return children;
}

// ── LoginGuard ────────────────────────────────────────────────
function LoginGuard({ children }) {
  const { admin, loading } = useAuth();
  if (loading) return <PageLoader />;
  if (admin) return <Navigate to="/admin/dashboard" replace />;
  return children;
}

// ── AppRoutes ─────────────────────────────────────────────────
function AppRoutes() {
  const location = useLocation();

  useEffect(() => {
    if (!location.hash) window.scrollTo(0, 0);
  }, [location.pathname, location.hash]);

  return (
      <Suspense fallback={<PageLoader />}>
        <Routes>
          {/* Public */}
          <Route path="/" element={<ErrorBoundary><HomePage /></ErrorBoundary>} />
          <Route path="/book" element={<ErrorBoundary><BookPage /></ErrorBoundary>} />
          <Route path="/payment/result" element={<ErrorBoundary><PaymentResult /></ErrorBoundary>} />
          <Route path="/login" element={<ErrorBoundary><CustomerLogin /></ErrorBoundary>} />
          <Route path="/taekwondo" element={<ErrorBoundary><Taekwondo /></ErrorBoundary>} />
          <Route path="/basketball" element={<ErrorBoundary><BasketballPage /></ErrorBoundary>} />
          <Route path="/pickleball" element={<ErrorBoundary><PickleballPage /></ErrorBoundary>} />
          <Route path="/gallery" element={<ErrorBoundary><Gallery /></ErrorBoundary>} />

          {/* Admin login */}
          <Route
            path="/admin/login"
            element={
              <LoginGuard>
                <AdminLogin />
              </LoginGuard>
            }
          />

          <Route
            path="/admin/register"
            element={
              <LoginGuard>
                <AdminRegister />
              </LoginGuard>
            }
          />

          {/* Protected admin shell */}
          <Route
            path="/admin"
            element={
              <AdminGuard>
                <ErrorBoundary>
                  <AdminLayout />
                </ErrorBoundary>
              </AdminGuard>
            }
          >
            <Route index element={<Navigate to="/admin/dashboard" replace />} />
            <Route path="dashboard" element={<ErrorBoundary><Dashboard /></ErrorBoundary>} />
            <Route path="bookings" element={<ErrorBoundary><Bookings /></ErrorBoundary>} />
            <Route path="courts" element={<ErrorBoundary><Courts /></ErrorBoundary>} />
            <Route path="slots" element={<ErrorBoundary><TimeSlots /></ErrorBoundary>} />
            <Route path="gallery" element={<ErrorBoundary><AdminGallery /></ErrorBoundary>} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <CustomerAuthProvider>
        <AppRoutes />
        <IosInstallPrompt />
      </CustomerAuthProvider>
    </AuthProvider>
  );
}