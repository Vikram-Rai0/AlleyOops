import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';

const NAV_LINKS = [
  { to: '/', label: 'Home', end: true },
  { to: '/about', label: 'About', end: true },
  { to: '/sports', label: 'Sports', end: false },
  { to: '/book-court', label: 'Book Court', end: true },
  { to: '/contact', label: 'Contact', end: true },
];

function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <nav className="bg-brand-900 text-white shadow-lg" role="navigation" aria-label="Main navigation">
      <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">
        <Link to="/" className="font-display text-2xl font-bold tracking-wide">
          SPORT<span className="text-brand-500">ZONE</span>
        </Link>

        {/* Desktop */}
        <div className="hidden md:flex items-center gap-6 text-sm font-medium">
          {NAV_LINKS.map(({ to, label, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                isActive
                  ? 'text-brand-500 font-semibold'
                  : 'text-slate-300 hover:text-white transition-colors'
              }
            >
              {label}
            </NavLink>
          ))}
          <Link
            to="/book-court"
            className="bg-brand-500 hover:bg-brand-600 text-white px-4 py-2 rounded-lg font-semibold transition-colors ml-2"
          >
            Book Now
          </Link>
        </div>

        {/* Mobile Toggle */}
        <button
          type="button"
          className="md:hidden p-1"
          onClick={() => setMenuOpen((v) => !v)}
          aria-expanded={menuOpen}
          aria-controls="mobile-menu"
          aria-label="Toggle navigation menu"
        >
          <div className="space-y-1.5">
            <span className={`block w-6 h-0.5 bg-white transition-all duration-200 ${menuOpen ? 'rotate-45 translate-y-2' : ''}`} />
            <span className={`block w-6 h-0.5 bg-white transition-all duration-200 ${menuOpen ? 'opacity-0' : ''}`} />
            <span className={`block w-6 h-0.5 bg-white transition-all duration-200 ${menuOpen ? '-rotate-45 -translate-y-2' : ''}`} />
          </div>
        </button>
      </div>

      {/* Mobile Menu */}
      {menuOpen && (
        <div id="mobile-menu" className="md:hidden px-4 pb-4 flex flex-col gap-3 text-sm border-t border-brand-700 pt-3">
          {NAV_LINKS.map(({ to, label, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              onClick={() => setMenuOpen(false)} 
              className={({ isActive }) =>
                `py-1 ${isActive ? 'text-brand-500 font-semibold' : 'text-slate-300'}`
              }
            >
              {label}
            </NavLink>
          ))}
          <Link
            to="/book-court"
            onClick={() => setMenuOpen(false)} 
            className="bg-brand-500 text-white text-center py-2 rounded-lg font-semibold mt-1"
          >
            Book Now
          </Link>
        </div>
      )}
    </nav>
  );
}

export default Navbar;