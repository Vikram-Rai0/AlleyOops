// layouts/AdminLayout.jsx
import { NavLink } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { formatCountdown } from "../utils/format";

const NAV_ITEMS = [
  { to: "/admin/dashboard", label: "Dashboard", icon: "📊" },
  { to: "/admin/bookings",  label: "Bookings",  icon: "📋" },
  { to: "/admin/courts",    label: "Courts",    icon: "🏟" },
  { to: "/admin/slots",     label: "Time Slots", icon: "⏰" },
];

export default function AdminLayout({ children }) {
  const { logout, admin, sessionSecondsLeft } = useAuth();

  const isWarning =
    sessionSecondsLeft !== null && sessionSecondsLeft < 300;

  // Avoid recalculating multiple times
  const countdown =
    sessionSecondsLeft !== null
      ? formatCountdown(sessionSecondsLeft)
      : null;

  const handleLogout = () => {
    if (window.confirm("Are you sure you want to logout?")) {
      logout();
    }
  };

  return (
    <div className="min-h-screen flex">

      {/* ── Sidebar ───────────────────────── */}
      <aside className="w-56 bg-brand-900 text-white flex flex-col flex-shrink-0">

        {/* Branding */}
        <div className="p-5 border-b border-slate-700">
          <p className="font-display text-xl font-bold tracking-wide">
            SPORTZONE
          </p>
          <p className="text-xs text-slate-400">Admin Panel</p>

          <p className="text-xs text-brand-400 mt-1.5 truncate">
            <span aria-hidden="true">👤 </span>
            {admin?.username ?? "…"}
          </p>
        </div>

        {/* Navigation */}
        <nav className="flex-1 p-4 space-y-1" aria-label="Admin navigation">
          {NAV_ITEMS.map(({ to, label, icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition-colors ${
                  isActive
                    ? "bg-brand-500 text-white"
                    : "text-slate-300 hover:bg-slate-700 hover:text-white"
                }`
              }
            >
              <span aria-hidden="true">{icon}</span>
              {label}
            </NavLink>
          ))}
        </nav>

        {/* Session Timer */}
        {countdown && (
          <div
            role="timer"
            aria-label={`Session expires in ${countdown}`}
            className={`mx-4 mb-3 px-3 py-2 rounded-lg text-xs text-center transition-colors ${
              isWarning
                ? "bg-red-900/60 text-red-300 animate-pulse"
                : "bg-slate-800 text-slate-400"
            }`}
          >
            <span aria-hidden="true">
              {isWarning ? "⚠️ " : "🕐 "}
            </span>
            Session: {countdown}
          </div>
        )}

        {/* Logout */}
        <div className="p-4 border-t border-slate-700">
          <button
            onClick={handleLogout}
            className="w-full text-left text-sm text-slate-400 hover:text-red-400 px-3 py-2 rounded-lg hover:bg-red-900/20 transition-colors"
          >
            <span aria-hidden="true">🚪 </span>
            Logout
          </button>
        </div>

      </aside>

      {/* ── Main Content ───────────────────── */}
      <main className="flex-1 bg-slate-100 p-8 overflow-y-auto min-w-0">
        {children}
      </main>
    </div>
  );
}