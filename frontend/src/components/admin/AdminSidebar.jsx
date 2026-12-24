// src/components/admin/AdminSidebar.jsx
import { useState, useEffect, useCallback } from "react";
import { NavLink, useNavigate, useLocation } from "react-router-dom";
import {
  LayoutDashboard, Calendar, Trophy, Clock,
  Images, LogOut, Menu, X,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import toast from "react-hot-toast";

const NAV = [
  { to: "/admin/dashboard", icon: LayoutDashboard, label: "Dashboard" },
  { to: "/admin/bookings",  icon: Calendar,         label: "Bookings" },
  { to: "/admin/courts",    icon: Trophy,            label: "Courts" },
  { to: "/admin/slots",     icon: Clock,             label: "Time Slots" },
  { to: "/admin/gallery",   icon: Images,            label: "Gallery" },
];

// ── SessionTimer ─────────────────────────────────────────────
function SessionTimer() {
  const [secs, setSecs] = useState(30 * 60);

  useEffect(() => {
    const id = setInterval(() => setSecs((s) => (s > 0 ? s - 1 : 0)), 1000);
    return () => clearInterval(id);
  }, []);

  const m = String(Math.floor(secs / 60)).padStart(2, "0");
  const s = String(secs % 60).padStart(2, "0");
  const isLow = secs < 5 * 60;

  return (
    <div
      role="timer"
      aria-label={`Session expires in ${m}:${s}`}
      className={[
        "mb-3 rounded-md border px-3.5 py-3 transition-colors",
        isLow ? "border-red-500/30 bg-red-500/5" : "border-white/6",
      ].join(" ")}
    >
      <div className="mb-1 flex items-center gap-2">
        <p className="text-[10px] font-bold uppercase tracking-widest text-gray-500">
          Session
        </p>
        <span
          aria-hidden="true"
          className={[
            "h-1.5 w-1.5 rounded-md animate-pulse",
            isLow ? "bg-red-400" : "bg-green-400",
          ].join(" ")}
        />
      </div>
      <p
        className={[
          "font-display text-xl font-bold tracking-widest",
          isLow ? "text-red-400" : "text-white",
        ].join(" ")}
      >
        {m}:{s}
      </p>
    </div>
  );
}

// ── SidebarContent ────────────────────────────────────────────
function SidebarContent({ onClose }) {
  const { admin, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    toast.success("Logged out.");
    navigate("/admin/login");
  };

  return (
    <div className="flex h-full flex-col">

      {/* Logo row */}
      <div
        className="flex flex-shrink-0 items-center justify-between
             border-b border-white/6 px-5 pb-4"
        style={{ paddingTop: 'calc(env(safe-area-inset-top) + 1rem)' }}
      >
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center
                          rounded-md bg-[#C8341A] text-xs font-black
                          tracking-widest text-white font-display">
            SZ
          </div>
          <span className="font-display text-base font-black
                           tracking-[0.12em] uppercase text-white">
            Sportzone
          </span>
        </div>

        {/* Close — mobile only, proper 44 × 44 touch target */}
        {onClose && (
          <button
            onClick={onClose}
            aria-label="Close navigation"
            className="md:hidden -mr-1 flex h-11 w-11 items-center justify-center
                       rounded-md text-gray-400 transition-colors
                       hover:bg-white/8 hover:text-white
                       focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/30"
          >
            <X size={18} aria-hidden="true" />
          </button>
        )}
      </div>

      {/* Nav links */}
      <nav className="flex-1 overflow-y-auto px-3 py-5" aria-label="Admin navigation">
        <p className="mb-3 px-3 text-[10px] font-bold uppercase
                      tracking-widest text-gray-600">
          Manage
        </p>
        <ul className="space-y-0.5" role="list">
          {NAV.map((item) => {
            const NavIcon = item.icon;
            return (
            <li key={item.to}>
              <NavLink
                to={item.to}
                onClick={onClose}
                end
                className={({ isActive }) =>
                  [
                    "flex items-center gap-3 rounded-md px-3 py-2.5",
                    "text-sm font-medium transition-all duration-150",
                    /* 44 px min touch height on mobile */
                    "min-h-[44px] md:min-h-0",
                    isActive
                      ? "bg-[#C8341A] text-white shadow-lg shadow-[#C8341A]/20"
                      : "text-gray-300 hover:bg-white/6 hover:text-white",
                  ].join(" ")
                }
              >
                <NavIcon size={16} className="flex-shrink-0" aria-hidden="true" />
                {item.label}
              </NavLink>
            </li>
            );
          })}
        </ul>
      </nav>

      {/* Bottom: timer + user + logout */}
      <div className="flex-shrink-0 border-t border-white/6 px-3 pb-4 pt-4">
        <SessionTimer />

        <div className="mb-3 flex items-center gap-2.5 px-1">
          <div
            aria-hidden="true"
            className="flex h-8 w-8 flex-shrink-0 items-center justify-center
                       rounded-md bg-[#C8341A] text-sm font-bold text-white"
          >
            {admin?.username?.charAt(0).toUpperCase() ?? "A"}
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold capitalize text-white">
              {admin?.username ?? "Admin"}
            </p>
            <p className="truncate text-xs text-gray-500">
              admin@sportzone.np
            </p>
          </div>
        </div>

        <button
          onClick={handleLogout}
          className="flex w-full items-center gap-2 rounded- px-1 py-1.5
                     text-sm font-medium text-gray-500 transition-colors
                     hover:bg-white/5 hover:text-white
                     min-h-[44px] md:min-h-0
                     focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/30"
        >
          <LogOut size={15} aria-hidden="true" />
          Sign out
        </button>
      </div>
    </div>
  );
}

// ── AdminSidebar ──────────────────────────────────────────────
export default function AdminSidebar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();

  // Close drawer on every route change
  useEffect(() => {
    const timeout = setTimeout(() => setMobileOpen(false), 0);
    return () => clearTimeout(timeout);
  }, [location.pathname]);

  // Close on Escape
  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (e) => { if (e.key === "Escape") setMobileOpen(false); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [mobileOpen]);

  // Lock body scroll while drawer is open
  useEffect(() => {
    document.body.style.overflow = mobileOpen ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [mobileOpen]);

  const open = useCallback(() => setMobileOpen(true), []);
  const close = useCallback(() => setMobileOpen(false), []);

  return (
    <>
      {/*
        Mobile hamburger
        ─────────────────────────────────────────────────────────
        z-30 keeps it below the sidebar (z-50) but above page content.
        The topbar in AdminLayout reserves a 44 px slot on the left so
        this button doesn't overlap the breadcrumb text.
      */}

      <button
        onClick={open}
        aria-label="Open navigation"
        aria-expanded={mobileOpen}
        aria-controls="admin-mobile-sidebar"
        style={{ top: 'calc(env(safe-area-inset-top) + 11px)' }}
        className={[
          "md:hidden",
          "fixed left-3 z-30",
          "flex h-9 w-9 items-center justify-center",
          "rounded-sm border border-black/30",
          "text-black transition-colors hover:text-white",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/30",
          mobileOpen && "opacity-0 pointer-events-none",
        ].join(" ")}
      >
        <Menu size={18} aria-hidden="true" />
      </button>

      {/* Overlay */}
      <div
        aria-hidden="true"
        onClick={close}
        className={[
          "fixed inset-0 z-40 bg-black/60 backdrop-blur-sm transition-opacity duration-300 md:hidden",
          mobileOpen
            ? "opacity-100 pointer-events-auto"
            : "opacity-0 pointer-events-none",
        ].join(" ")}
      />

      {/* Desktop sidebar — always visible */}
      <aside
        aria-label="Admin sidebar"
        className="hidden md:flex fixed inset-y-0 left-0 z-30 w-60
                   flex-col border-r border-white/5 bg-[#1A1D23]"
      >
        <SidebarContent />
      </aside>

      {/* Mobile sidebar — slides in from left */}
      <aside
        id="admin-mobile-sidebar"
        aria-label="Admin navigation"
        aria-hidden={!mobileOpen}
        className={[
          "md:hidden",
          "fixed inset-y-0 left-0 z-50",
          /*
            w-[min(16rem,85vw)] — 256 px on most phones, but never
            more than 85 % of viewport so content is always peeking.
          */
          "w-[min(16rem,85vw)]",
          "flex flex-col border-r border-white/5 bg-[#1A1D23]",
          "transition-transform duration-300 ease-out-expo",
          mobileOpen ? "translate-x-0" : "-translate-x-full",
        ].join(" ")}
      >
        <SidebarContent onClose={close} />
      </aside>
    </>
  );
}