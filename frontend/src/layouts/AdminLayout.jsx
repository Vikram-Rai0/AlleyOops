import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

/* Sidebar menu items */
const NAV_ITEMS = [
  { to: '/admin/dashboard', label: 'Dashboard', icon: '📊' },
  { to: '/admin/bookings', label: 'Bookings', icon: '📋' },
  { to: '/admin/courts', label: 'Courts', icon: '🏟' },
  { to: '/admin/slots', label: 'Time Slots', icon: '⏰' },
];

/* Format time like 05:30 */
function formatCountdown(seconds) {
  if (!seconds || seconds <= 0) return "00:00";

  const minutes = Math.floor(seconds / 60)
    .toString()
    .padStart(2, '0');

  const secs = (seconds % 60)
    .toString()
    .padStart(2, '0');

  return `${minutes}:${secs}`;
}

export default function AdminLayout({ children }) {
  const { logout, admin, sessionSecondsLeft } = useAuth();

  const isWarning =
    sessionSecondsLeft !== null && sessionSecondsLeft < 300;

  return (
    <div className="min-h-screen flex">

      {/* ───── Sidebar ───── */}
      <aside className="w-56 bg-brand-900 text-white flex flex-col">

        {/* Logo + Admin info */}
        <div className="p-5 border-b border-brand-700">
          <p className="text-xl font-bold">SPORTZONE</p>
          <p className="text-xs text-slate-400">Admin Panel</p>

          {/* Show admin name */}
          <p className="text-xs text-brand-400 mt-1">
            👤 {admin?.username || "Not logged in"}
          </p>
        </div>

        {/* Navigation */}
        <nav className="flex-1 p-4 space-y-1">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `flex items-center gap-2 px-3 py-2 rounded-lg text-sm ${
                  isActive
                    ? 'bg-brand-500 text-white'
                    : 'text-slate-300 hover:bg-brand-800 hover:text-white'
                }`
              }
            >
              <span>{item.icon}</span>
              {item.label}
            </NavLink>
          ))}
        </nav>

        {/* Session Timer */}
        {sessionSecondsLeft !== null && (
          <div
            className={`mx-4 mb-3 px-3 py-2 rounded text-xs text-center ${
              isWarning
                ? 'bg-red-900/60 text-red-300'
                : 'bg-brand-800 text-slate-400'
            }`}
          >
            {isWarning ? "⚠️ " : "🕐 "}
            Session: {formatCountdown(sessionSecondsLeft)}
          </div>
        )}

        {/* Logout */}
        <div className="p-4 border-t border-brand-700">
          <button
            onClick={logout}
            className="w-full text-left text-sm text-slate-400 hover:text-red-400 px-3 py-2 rounded hover:bg-red-900/20"
          >
            🚪 Logout
          </button>
        </div>

      </aside>

      {/* ───── Main Content ───── */}
      <main className="flex-1 bg-slate-100 p-8 overflow-y-auto">
        {children}
      </main>
    </div>
  );
}