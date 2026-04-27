import { NavLink, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { formatCountdown } from "../utils/format";

const NAV = [
  { to: "/admin/dashboard", label: "Dashboard", icon: "📊" },
  { to: "/admin/bookings", label: "Bookings", icon: "📋" },
  { to: "/admin/courts", label: "Courts", icon: "🏟" },
  { to: "/admin/slots", label: "Time Slots", icon: "⏰" },
];

export default function AdminLayout({ children }) {
  const { logout, admin, sessionSecondsLeft } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const isWarn = sessionSecondsLeft !== null && sessionSecondsLeft < 300;

  const handleLogout = () => {
    if (window.confirm("Logout?")) {
      logout();
      navigate("/admin/login");
    }
  };

  // Dynamic breadcrumb
  const pathParts = location.pathname.split("/").filter(Boolean);

  return (
    <div className="flex min-h-screen bg-[var(--cream)]">

      {/* Sidebar */}
      <aside className="w-[220px] bg-[var(--black)] flex flex-col flex-shrink-0 sticky top-0 h-screen">

        {/* Logo */}
        <div className="px-5 py-6 border-b border-white/6 flex items-center gap-2.5">
          <div className="w-8 h-8 bg-[var(--red)] rounded-md flex items-center justify-center text-white text-sm font-bold">SZ</div>
          <span className="text-white text-[18px] tracking-wide">SPORTZONE</span>
        </div>

        {/* Nav */}
        <div className="px-3 pt-3 pb-1">
          <p className="text-[10px] uppercase text-white/25 px-3 py-2">Manage</p>
          {NAV.map(({ to, label, icon }) => (
            <NavLink
              key={to}
              to={to}
              aria-current={({ isActive }) => isActive ? "page" : undefined}
              className={({ isActive }) =>
                `flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition ${isActive
                  ? "bg-red-600 text-white"
                  : "text-white/60 hover:text-white hover:bg-white/10"
                }`
              }
            >
              <span>{icon}</span>
              {label}
            </NavLink>
          ))}
        </div>

        {/* Bottom */}
        <div className="mt-auto px-3 pb-4 border-t border-white/6 pt-4">

          {/* Session */}
          {sessionSecondsLeft !== null && (
            <div className="px-3 py-3 bg-white/5 rounded-xl mb-3 border border-white/10">
              <p className="text-[10px] text-white/40 mb-1">Session</p>
              <p className={`text-xl text-white ${isWarn ? "animate-pulse text-red-400" : ""}`}>
                {formatCountdown(sessionSecondsLeft)}
              </p>
            </div>
          )}

          {/* User */}
          <div className="flex items-center gap-2 mb-3">
            <div className="w-8 h-8 rounded-full bg-red-600 flex items-center justify-center text-white text-sm font-bold">
              {admin?.username?.[0]?.toUpperCase() || "A"}
            </div>
            <div>
              <p className="text-sm text-white">{admin?.username || "Admin"}</p>
              <p className="text-xs text-white/40">admin@sportzone.np</p>
            </div>
          </div>

          {/* Logout */}
          <button
            onClick={handleLogout}
            className="w-full text-left text-sm text-white/50 hover:text-red-400 px-3 py-2 rounded-lg hover:bg-red-900/20 transition"
          >
            🚪 Logout
          </button>
        </div>
      </aside>

      {/* Main */}
      <div className="flex-1 flex flex-col min-w-0">

        {/* Header */}
        <header className="bg-white border-b h-16 flex items-center justify-between px-6 sticky top-0 z-10">

          {/* Breadcrumb */}
          <nav className="flex items-center gap-2 text-sm">
            {pathParts.map((part, i) => {
              const path = "/" + pathParts.slice(0, i + 1).join("/");
              return (
                <span key={path} className="flex items-center gap-2">
                  {i > 0 && <span>›</span>}
                  <NavLink
                    to={path}
                    className="text-gray-600 hover:text-black"
                  >
                    {part.charAt(0).toUpperCase() + part.slice(1)}
                  </NavLink>
                </span>
              );
            })}
          </nav>

          {/* Actions */}
          <button
            onClick={() => navigate("/")}
            className="bg-red-600 hover:bg-red-500 text-white px-4 py-2 rounded-lg text-sm font-semibold"
          >
            View Site ↗
          </button>
        </header>

        {/* Content */}
        <main className="flex-1 p-8 overflow-y-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
