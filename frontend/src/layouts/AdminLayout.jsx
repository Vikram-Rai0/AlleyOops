// src/layouts/AdminLayout.jsx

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
  "/admin/bookings": "Bookings",
  "/admin/courts": "Courts",
  "/admin/slots": "Time Slots",
  "/admin/gallery": "Gallery",
};

// Top bar height, kept as one constant so the fixed header and the
// content offset below it can never drift out of sync.
const TOPBAR_HEIGHT = "calc(3.5rem + env(safe-area-inset-top))";

// ── VAPID key helper ───────────────────────────────────────────
function urlBase64ToUint8Array(base64String) {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(base64);
  return Uint8Array.from([...raw].map((c) => c.charCodeAt(0)));
}

// ── Silent re-subscribe ────────────────────────────────────────
function useSubscribeToPush() {
  return useCallback(async () => {
    if (!("serviceWorker" in navigator) || !("PushManager" in window)) return;
    if (Notification.permission !== "granted") return;

    const { data } = await pushApi.getVapidKey();
    const applicationServerKey = urlBase64ToUint8Array(data.data.publicKey);
    const reg = await navigator.serviceWorker.ready;
    const subscription = await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey,
    });
    await pushApi.subscribe(subscription.toJSON());
  }, []);
}

// ── Layout ─────────────────────────────────────────────────────
export default function AdminLayout() {
  const { pathname } = useLocation();
  const crumb = CRUMBS[pathname] ?? "";

  // SW update: skip waiting immediately, SW_ACTIVATED handles the refetch
  const {
    needRefresh: [needRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onNeedRefresh() { },
    onOfflineReady() { },
  });

  useEffect(() => {
    if (needRefresh) updateServiceWorker(false);
  }, [needRefresh, updateServiceWorker]);

  const subscribeToPush = useSubscribeToPush();
  useSWMessages({ subscribeToPush });

  return (
    <div
      className="flex min-h-screen bg-[hsl(var(--charcoal))]"
      style={{
        paddingBottom: "env(safe-area-inset-bottom)",
        paddingLeft: "env(safe-area-inset-left)",
        paddingRight: "env(safe-area-inset-right)",
      }}
    >
      <AdminSidebar />

      {/*
        ✅ Removed duplicate `min-h-screen` — outer div owns it.
           Inner just needs flex-1 to fill remaining space.
           Double min-h-screen caused 200vh scroll height on mobile Safari.

        paddingTop here reserves space for the now-fixed top bar below,
        since a fixed element no longer pushes flow content down on its own.
      */}
      <div
        className="flex min-w-0 flex-1 flex-col md:ml-60"
        style={{ paddingTop: TOPBAR_HEIGHT }}
      >

        {/* ── Top bar — fixed, not sticky, so it stays pinned
              regardless of any transformed/scrolling ancestor ── */}
        <header
          aria-label="Admin top bar"
          className="fixed inset-x-0 top-0 z-20 flex items-center justify-between gap-2
                     border-b border-border bg-card/95 backdrop-blur-sm
                     px-3 sm:px-5 lg:px-6 md:left-60"
          style={{
            paddingTop: "env(safe-area-inset-top)",
            height: TOPBAR_HEIGHT,
          }}
        >
          {/* Breadcrumb */}
          <div className="flex min-w-0 items-center gap-2">
            {/*
              ✅ w-9 → w-10: spacer now matches the actual hamburger button
                 width (w-10) in AdminSidebar so breadcrumb doesn't overlap it.
            */}
            <div className="w-10 flex-shrink-0 md:hidden" aria-hidden="true" />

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