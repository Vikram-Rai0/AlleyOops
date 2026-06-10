// src/layouts/AdminLayout.jsx
//
// Requires vite-plugin-pwa for useRegisterSW.
// If not yet installed:  npm i -D vite-plugin-pwa
// Then add to vite.config.js:
//   import { VitePWA } from "vite-plugin-pwa"
//   plugins: [react(), VitePWA({ srcDir: "src", filename: "sw.js", strategies: "injectManifest" })]

import { useEffect, useCallback } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { ChevronRight } from "lucide-react";
import { useRegisterSW } from "virtual:pwa-register/react";
import AdminSidebar from "../components/admin/AdminSidebar";
import NotificationBell from "../components/admin/NotificationBell";
import PushNotificationToggle from "../components/admin/PushNotificationToggle";
import { ErrorBoundary } from "../components/ErrorBoundary";
import { useSWMessages } from "../hooks/useSWMessages";
import { pushApi } from "../api/index";

// ── Breadcrumb map ─────────────────────────────────────────────
const CRUMBS = {
  "/admin/dashboard": "Dashboard",
  "/admin/bookings":  "Bookings",
  "/admin/courts":    "Courts",
  "/admin/slots":     "Time Slots",
};

// ── VAPID key helper (same as PushNotificationToggle) ──────────
// Kept here so AdminLayout can silently re-subscribe after SW rotation
// without importing from a component file.
function urlBase64ToUint8Array(base64String) {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64  = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw     = atob(base64);
  return Uint8Array.from([...raw].map((c) => c.charCodeAt(0)));
}

// ── Silent re-subscribe ────────────────────────────────────────
// Called by useSWMessages when the browser broadcasts PUSH_SUBSCRIPTION_LOST
// (SW replacement / browser key rotation). Runs silently — no toast, no UI.
function useSubscribeToPush() {
  return useCallback(async () => {
    if (!("serviceWorker" in navigator) || !("PushManager" in window)) return;
    if (Notification.permission !== "granted") return;

    const { data }           = await pushApi.getVapidKey();
    const applicationServerKey = urlBase64ToUint8Array(data.data.publicKey);
    const reg                = await navigator.serviceWorker.ready;
    const subscription       = await reg.pushManager.subscribe({
      userVisibleOnly:    true,
      applicationServerKey,
    });
    await pushApi.subscribe(subscription.toJSON());
  }, []);
}

// ── Layout ─────────────────────────────────────────────────────
export default function AdminLayout() {
  const { pathname } = useLocation();
  const crumb        = CRUMBS[pathname] ?? "";

  // ── SW update flow ───────────────────────────────────────────
  // useRegisterSW detects when a new SW is waiting.
  // We send SKIP_WAITING immediately (no banner needed for an admin tool).
  // updateServiceWorker(false) = skip + activate without forcing a page reload.
  // The new SW then broadcasts SW_ACTIVATED → useSWMessages → invalidateQueries.
  const {
    needRefresh: [needRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onNeedRefresh() {}, // sets needRefresh = true; we handle it in the effect below
    onOfflineReady() {},
  });

  useEffect(() => {
    if (needRefresh) {
      // false = don't force a full page reload; let SW_ACTIVATED handle the refetch
      updateServiceWorker(false);
    }
  }, [needRefresh, updateServiceWorker]);

  // ── SW message handler ───────────────────────────────────────
  // Mounted here (persistent layout) so it survives page navigation.
  // Handles SW_ACTIVATED → invalidate ["slots"]
  // Handles PUSH_SUBSCRIPTION_LOST → silently re-subscribe
  const subscribeToPush = useSubscribeToPush();
  useSWMessages({ subscribeToPush });

  // ── Render ───────────────────────────────────────────────────
  return (
    <div
      className="flex min-h-screen bg-[hsl(var(--charcoal))]"
      style={{
        paddingBottom: "env(safe-area-inset-bottom)",
        paddingLeft:   "env(safe-area-inset-left)",
        paddingRight:  "env(safe-area-inset-right)",
      }}
    >
      <AdminSidebar />

      <div className="flex min-h-screen min-w-0 flex-1 flex-col md:ml-60">

        {/* ── Top bar ──────────────────────────────────────── */}
        <header
          aria-label="Admin top bar"
          className="sticky top-0 z-20 flex items-center justify-between gap-2
                     border-b border-border bg-card/95 backdrop-blur-sm
                     px-3 sm:px-5 lg:px-6"
          style={{
            paddingTop: "env(safe-area-inset-top)",
            height:     "calc(3.5rem + env(safe-area-inset-top))",
          }}
        >
          {/* Breadcrumb */}
          <div className="flex min-w-0 items-center gap-2">
            {/* Spacer so breadcrumb doesn't overlap hamburger on mobile */}
            <div className="w-9 flex-shrink-0 md:hidden" aria-hidden="true" />

            <nav
              aria-label="Breadcrumb"
              className="flex min-w-0 items-center gap-1 text-sm"
            >
              <span className="hidden flex-shrink-0 text-muted-foreground sm:inline">
                Admin
              </span>
              <ChevronRight
                size={13}
                aria-hidden="true"
                className="hidden flex-shrink-0 text-muted-foreground/40 sm:block"
              />
              <span className="truncate font-semibold text-foreground">
                {crumb}
              </span>
            </nav>
          </div>

          {/* Actions */}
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

        {/* ── Page content ─────────────────────────────────── */}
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