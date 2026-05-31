import { Routes, Route, Navigate } from "react-router-dom";
import { Suspense, lazy } from "react";
import { ErrorBoundary }  from "./components/ErrorBoundary";
import { useAuth }        from "./context/AuthContext.js";
import { AuthProvider }   from "./context/AuthProvider.jsx";
import AdminLayout        from "./layouts/AdminLayout.jsx";
import { PageLoader }     from "./components/ui/Spinner";
import ScrollToTop from "./components/ScrollToTop.jsx";

// ── Public pages (lazy — not needed immediately) ──────────────
const HomePage  = lazy(() => import("./pages/HomePage"));
const BookPage  = lazy(() => import("./pages/BookPage"));
const Taekwondo = lazy(() => import("./pages/Taekwondo")); 
const BasketballPage = lazy(() => import("./pages/BasketballPage"));
const PickleballPage = lazy(() => import("./pages/PickleballPage"));

// ── Admin pages ───────────────────────────────────────────────
const AdminLogin = lazy(() => import("./pages/admin/AdminLogin"));
const Dashboard  = lazy(() => import("./pages/admin/Dashboard"));
const Bookings   = lazy(() => import("./pages/admin/Bookings"));
const Courts     = lazy(() => import("./pages/admin/Courts"));
const TimeSlots  = lazy(() => import("./pages/admin/TimeSlots"));


// ── AdminGuard ────────────────────────────────────────────────
function AdminGuard({ children }) {
  const { admin, loading } = useAuth();
  if (loading)  return <PageLoader />;
  if (!admin)   return <Navigate to="/admin/login" replace />;
  return children;
}

// ── LoginGuard ────────────────────────────────────────────────
function LoginGuard({ children }) {
  const { admin, loading } = useAuth();
  if (loading) return <PageLoader />;
  if (admin)   return <Navigate to="/admin/dashboard" replace />;
  return children;
}

function AppRoutes() {
  return (
    <Suspense fallback={<PageLoader />}>
       <ScrollToTop /> 
      <Routes>
        {/* Public */}
        <Route path="/"          element={<ErrorBoundary><HomePage /></ErrorBoundary>} />
        <Route path="/book"      element={<ErrorBoundary><BookPage /></ErrorBoundary>} />
        <Route path="/taekwondo" element={<ErrorBoundary><Taekwondo /></ErrorBoundary>} />
        <Route path="/basketball" element={<ErrorBoundary><BasketballPage /></ErrorBoundary>} />
        <Route path="/pickleball" element={<ErrorBoundary><PickleballPage /></ErrorBoundary>} />


        {/* Admin login */}
        <Route
          path="/admin/login"
          element={
            <LoginGuard>
              <AdminLogin />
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
          <Route index         element={<Navigate to="/admin/dashboard" replace />} />
          <Route path="dashboard" element={<ErrorBoundary><Dashboard /></ErrorBoundary>} />
          <Route path="bookings"  element={<ErrorBoundary><Bookings /></ErrorBoundary>} />
          <Route path="courts"    element={<ErrorBoundary><Courts /></ErrorBoundary>} />
          <Route path="slots"     element={<ErrorBoundary><TimeSlots /></ErrorBoundary>} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppRoutes />
    </AuthProvider>
  );
}