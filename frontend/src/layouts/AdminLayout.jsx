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
  const crumb = CRUMBS[pathname] || "";

  return (
    <div className="flex min-h-screen bg-[#1A1D23]">
      <AdminSidebar />

      {/* Main — offset only on md+ */}
      <div className="flex-1 flex flex-col min-h-screen md:ml-60">
        {/* Top bar */}
        <header className="sticky top-0 z-20 bg-white border-b border-gray-100 px-4 sm:px-6 py-3 flex items-center justify-between gap-3">

          {/* Left: breadcrumb (hamburger is in AdminSidebar on mobile) */}
          <div className="flex items-center gap-2 min-w-0 ml-10 md:ml-0">
            <div className="flex items-center gap-1.5 text-sm text-gray-500 min-w-0">
              <span className="hidden sm:inline text-gray-400">Admin</span>
              <ChevronRight size={13} className="hidden sm:block text-gray-300 flex-shrink-0" />
              <span className="font-semibold text-gray-800 truncate">{crumb}</span>
            </div>
          </div>

          {/* Center: search (hidden on small screens) */}
          <div className="hidden lg:flex items-center gap-2 bg-gray-50 border border-gray-200 rounded-lg px-3 py-2 w-56 xl:w-72">
            <svg className="text-gray-400 flex-shrink-0" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="11" cy="11" r="8" /><path d="m21 21-4.35-4.35" />
            </svg>
            <span className="text-sm text-gray-400 flex-1 truncate">Search bookings, courts…</span>
            <kbd className="text-[10px] text-gray-400 bg-white border border-gray-200 rounded px-1.5 py-0.5 flex-shrink-0">⌘K</kbd>
          </div>

          {/* Right */}
          <div className="flex items-center gap-2 sm:gap-3 flex-shrink-0">
            <Link
              to="/"
              target="_blank"
              className="hidden sm:flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-800 transition-colors font-medium"
            >
              <ExternalLink size={14} />
              <span>View site</span>
            </Link>
            <button className="relative p-1.5 text-gray-400 hover:text-gray-700 transition-colors rounded-lg hover:bg-gray-100">
              <Bell size={17} />
              <span className="absolute top-1 right-1 w-1.5 h-1.5 bg-[#C8341A] rounded-full" />
            </button>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 bg-[#f8f8f6] p-4 sm:p-6 md:p-8">
          <div className="max-w-7xl mx-auto">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}