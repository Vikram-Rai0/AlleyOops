import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { Suspense, lazy } from "react";
import { Toaster } from "react-hot-toast";
import { AuthProvider } from "./context/AuthContext";
import ProtectedRoute from "./components/ui/ProtectedRoute";

// Layouts
import PublicLayout from "./layouts/PublicLayout";
import AdminLayout from "./layouts/AdminLayout";

/* ─────────────────────────────
   LAZY LOADED PAGES (PERFORMANCE)
───────────────────────────── */
const HomePage = lazy(() => import("./pages/HomePage"));
const AboutPage = lazy(() => import("./pages/AboutPage"));
const SportsPage = lazy(() => import("./pages/SportsPage"));
const BookCourtPage = lazy(() => import("./pages/BookCourtPage"));
const ContactPage = lazy(() => import("./pages/ContactPage"));

const AdminLoginPage = lazy(() => import("./pages/AdminLoginPage"));
const AdminDashboardPage = lazy(() => import("./pages/AdminDashboardPage"));
const AdminBookingsPage = lazy(() => import("./pages/AdminBookingsPage"));
const AdminCourtsPage = lazy(() => import("./pages/AdminCourtsPage"));
const AdminSlotsPage = lazy(() => import("./pages/AdminSlotsPage"));

/* ─────────────────────────────
   LOADING UI
───────────────────────────── */
const Loader = () => (
  <div className="flex items-center justify-center min-h-screen text-gray-500">
    Loading...
  </div>
);

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>

        {/* Toasts */}
        <Toaster
          position="top-right"
          toastOptions={{
            duration: 4000,
            style: {
              background: "#1e293b",
              color: "#f1f5f9",
              fontSize: "14px",
              borderRadius: "12px",
              padding: "12px 16px",
            },
            success: { iconTheme: { primary: "#22c55e", secondary: "#f1f5f9" } },
            error: { iconTheme: { primary: "#ef4444", secondary: "#f1f5f9" } },
          }}
        />

        {/* Suspense for lazy loading */}
        <Suspense fallback={<Loader />}>
          <Routes>

            {/* ───── PUBLIC ROUTES ───── */}
            <Route path="/" element={<PublicLayout><HomePage /></PublicLayout>} />
            <Route path="/about" element={<PublicLayout><AboutPage /></PublicLayout>} />
            <Route path="/sports" element={<PublicLayout><SportsPage /></PublicLayout>} />
            <Route path="/sports/:slug" element={<PublicLayout><SportsPage /></PublicLayout>} />
            <Route path="/book-court" element={<PublicLayout><BookCourtPage /></PublicLayout>} />
            <Route path="/contact" element={<PublicLayout><ContactPage /></PublicLayout>} />

            {/* ───── ADMIN LOGIN ───── */}
            <Route path="/admin/login" element={<AdminLoginPage />} />

            {/* ───── ADMIN PROTECTED WRAPPER ───── */}
            <Route
              path="/admin"
              element={
                <ProtectedRoute>
                  <AdminLayout />
                </ProtectedRoute>
              }
            >
              <Route path="dashboard" element={<AdminDashboardPage />} />
              <Route path="bookings" element={<AdminBookingsPage />} />
              <Route path="courts" element={<AdminCourtsPage />} />
              <Route path="slots" element={<AdminSlotsPage />} />
            </Route>

            {/* ───── REDIRECTS ───── */}
            <Route path="/admin/" element={<Navigate to="/admin/dashboard" replace />} />

            {/* ───── 404 PAGE ───── */}
            <Route path="*" element={<div className="p-10 text-center">404 - Page Not Found</div>} />

          </Routes>
        </Suspense>

      </AuthProvider>
    </BrowserRouter>
  );
}