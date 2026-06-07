// src/layouts/AdminLayout.jsx
import { Outlet, useLocation, Link } from "react-router-dom";
import { ExternalLink, ChevronRight } from "lucide-react";
import AdminSidebar from "../components/admin/AdminSidebar";
import NotificationBell from "../components/admin/NotificationBell";
import PushNotificationToggle from "../components/admin/PushNotificationToggle";
import { ErrorBoundary } from "../components/ErrorBoundary";

const CRUMBS = {
  "/admin/dashboard": "Dashboard",
  "/admin/bookings": "Bookings",
  "/admin/courts": "Courts",
  "/admin/slots": "Time Slots",
};

export default function AdminLayout() {
  const { pathname } = useLocation();
  const crumb = CRUMBS[pathname] ?? "";

  return (
  <div className="flex min-h-screen bg-[hsl(var(--charcoal))]"
  style={{
    paddingBottom: 'env(safe-area-inset-bottom)',
    paddingLeft: 'env(safe-area-inset-left)',    // ← add
    paddingRight: 'env(safe-area-inset-right)',   // ← add
  }}>
      <AdminSidebar />

      <div className="flex min-h-screen min-w-0 flex-1 flex-col md:ml-60">
        <header
          aria-label="Admin top bar"
          className="sticky top-0 z-20 flex items-center justify-between gap-2
             border-b border-border bg-card/95 backdrop-blur-sm
             px-3 sm:px-5 lg:px-6"
          style={{
            paddingTop: 'env(safe-area-inset-top)',
            height: 'calc(3.5rem + env(safe-area-inset-top))',
          }}
        >
          <div className="flex min-w-0 items-center gap-2">
            <div className="w-9 flex-shrink-0 md:hidden" aria-hidden="true" />
            <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1 text-sm">
              <span className="hidden flex-shrink-0 text-muted-foreground sm:inline">
                Admin
              </span>
              <ChevronRight
                size={13}
                aria-hidden="true"
                className="hidden flex-shrink-0 text-muted-foreground/40 sm:block"
              />
              <span className="truncate font-semibold text-foreground">{crumb}</span>
            </nav>
          </div>

          <div className="flex flex-shrink-0 items-center gap-1 sm:gap-2">
            <ErrorBoundary
              fallback={
                <span className="sr-only" role="status">
                  Notifications unavailable
                </span>
              }
            >
              <PushNotificationToggle />
              <NotificationBell />
            </ErrorBoundary>
          </div>
        </header>

        <main
          id="main-content"
          aria-label="Page content"
          className="flex-1 bg-background p-3 xs:p-4 sm:p-5 lg:p-6 xl:p-8"
        >
          <div className="mx-auto max-w-7xl min-w-0">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}