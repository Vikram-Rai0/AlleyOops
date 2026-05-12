// src/layouts/AdminLayout.jsx
import { Outlet, useLocation, Link } from "react-router-dom";
import { ExternalLink, Bell, ChevronRight } from "lucide-react";
import AdminSidebar from "../components/admin/AdminSidebar";

const CRUMBS = {
  "/admin/dashboard": "Dashboard",
  "/admin/bookings":  "Bookings",
  "/admin/courts":    "Courts",
  "/admin/slots":     "Time Slots",
};

export default function AdminLayout() {
  const { pathname } = useLocation();
  const crumb = CRUMBS[pathname] ?? "";

  return (
    <div className="flex min-h-screen bg-[hsl(var(--charcoal))]">
      <AdminSidebar />

      {/*
        Main column
        ─────────────────────────────────────────────────────────
        md:ml-60  — offset for the fixed 240 px sidebar on md+.
        On mobile the sidebar overlays the page so no margin needed.
        min-w-0   — prevents flex children from blowing out the width.
      */}
      <div className="flex min-h-screen min-w-0 flex-1 flex-col md:ml-60">

        {/* ── Top bar ───────────────────────────────────────── */}
        <header
          aria-label="Admin top bar"
          className="sticky top-0 z-20 flex h-14 items-center justify-between gap-2
                     border-b border-border bg-card/95 backdrop-blur-sm
                     px-3 sm:px-5 lg:px-6"
        >

          {/* Left: hamburger spacer (mobile) + breadcrumb */}
          <div className="flex min-w-0 items-center gap-2">
            {/*
              On mobile the hamburger button lives at fixed top-[11px] left-3
              inside AdminSidebar (z-30). We reserve exactly that space here
              so the breadcrumb text never slides under it.
              On md+ the sidebar is always visible so no spacer needed.
            */}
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

          {/*
            Center: search bar
            Hidden below lg — too cramped on tablet/mobile.
            Uses flex-1 with a max-width cap so it never crowds the sides.
          */}
          <div
            aria-label="Search (press ⌘K)"
            className="hidden lg:flex items-center gap-2
                       w-52 xl:w-72 2xl:w-80
                       cursor-text rounded-lg border border-input bg-muted
                       px-3 py-2 transition-colors hover:border-border"
          >
            <svg
              className="flex-shrink-0 text-muted-foreground"
              width="13" height="13"
              viewBox="0 0 24 24" fill="none"
              stroke="currentColor" strokeWidth="2"
              aria-hidden="true"
            >
              <circle cx="11" cy="11" r="8" />
              <path d="m21 21-4.35-4.35" />
            </svg>
            <span className="flex-1 truncate text-sm text-muted-foreground">
              Search bookings, courts…
            </span>
            <kbd className="flex-shrink-0 rounded border border-border
                            bg-card px-1.5 py-0.5 text-[10px] text-muted-foreground">
              ⌘K
            </kbd>
          </div>

          {/* Right: actions */}
          <div className="flex flex-shrink-0 items-center gap-1 sm:gap-2">
            {/* "View site" — hidden on xs to save space */}
            <Link
              to="/"
              target="_blank"
              rel="noreferrer"
              className="btn-ghost hidden sm:inline-flex gap-1.5 px-2.5 py-1.5
                         text-sm text-muted-foreground hover:text-foreground"
            >
              <ExternalLink size={14} aria-hidden="true" />
              <span className="hidden md:inline">View site</span>
            </Link>

            {/* Notifications */}
            <button
              aria-label="Notifications"
              className="relative grid h-9 w-9 place-items-center rounded-lg
                         text-muted-foreground transition-colors
                         hover:bg-muted hover:text-foreground
                         focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Bell size={17} aria-hidden="true" />
              <span
                aria-hidden="true"
                className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-primary"
              />
            </button>
          </div>
        </header>

        {/* ── Page content ──────────────────────────────────── */}
        <main
          id="main-content"
          aria-label="Page content"
          className="flex-1 bg-background
                     p-3 xs:p-4 sm:p-5 lg:p-6 xl:p-8"
        >
          {/*
            max-w-7xl — readable upper bound on ultra-wide screens.
            min-w-0   — prevents table/chart children from overflowing.
          */}
          <div className="mx-auto max-w-7xl min-w-0">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}