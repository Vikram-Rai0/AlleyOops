import { useState, useEffect } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";

const LINKS = [
  { to: "/", label: "Home", end: true },
  { to: "/about", label: "About", end: true },
  { to: "/sports", label: "Sports", end: false },
  { to: "/book-court", label: "Book", end: true },
  { to: "/contact", label: "Contact", end: true },
];

function Navbar() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const loc = useLocation();

  // ✅ Close menu on route change
  useEffect(() => {
    setOpen(false);
  }, [loc.pathname]);

  // ✅ Scroll effect
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // ✅ Lock scroll when menu open
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <nav
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        scrolled
          ? "bg-black/70 backdrop-blur-xl border-b border-white/10"
          : "bg-transparent border-b border-transparent"
      }`}
      role="navigation"
      aria-label="Main navigation"
    >
      <div className="max-w-[1200px] mx-auto px-6 h-[68px] flex items-center justify-between">
        {/* Logo */}
        <Link to="/" className="flex items-center gap-2.5">
          <div className="w-9 h-9 bg-[var(--red)] rounded-lg flex items-center justify-center text-white font-bold">
            SZ
          </div>
          <span className="text-white text-lg font-semibold tracking-wide">
            SPORTZONE
          </span>
        </Link>

        {/* Desktop */}
        <div className="hidden md:flex items-center gap-2">
          {LINKS.map(({ to, label, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              aria-current={({ isActive }) =>
                isActive ? "page" : undefined
              }
              className={({ isActive }) =>
                `px-3 py-2 rounded-lg text-sm transition ${
                  isActive
                    ? "bg-white/10 text-white"
                    : "text-white/60 hover:text-white hover:bg-white/10"
                }`
              }
            >
              {label}
            </NavLink>
          ))}
        </div>

        {/* CTA */}
        <Link
          to="/book-court"
          className="hidden md:inline-flex bg-red-600 hover:bg-red-500 text-white px-4 py-2 rounded-lg text-sm font-semibold transition"
        >
          Book Court
        </Link>

        {/* Hamburger */}
        <button
          className="md:hidden"
          onClick={() => setOpen(!open)}
          aria-label="Toggle menu"
        >
          ☰
        </button>
      </div>

      {/* ✅ Overlay */}
      {open && (
        <div
          className="fixed inset-0 bg-black/50 z-40 md:hidden"
          onClick={() => setOpen(false)}
        />
      )}

      {/* Mobile Menu */}
      {open && (
        <div className="relative z-50 md:hidden bg-black/95 px-4 pb-4 pt-3 flex flex-col gap-2 transition-all duration-300">
          {LINKS.map(({ to, label, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `py-2 px-3 rounded text-sm ${
                  isActive
                    ? "bg-white/10 text-red-400"
                    : "text-white/70"
                }`
              }
            >
              {label}
            </NavLink>
          ))}

          <Link
            to="/book-court"
            className="mt-2 bg-red-600 text-white text-center py-2 rounded-lg font-semibold"
          >
            Book Now
          </Link>
        </div>
      )}
    </nav>
  );
}

function Footer() {
  return (
    <footer className="bg-black text-white/60 py-16 px-6">
      <div className="max-w-[1200px] mx-auto grid md:grid-cols-3 gap-10">
        <div>
          <h2 className="text-white text-xl font-bold mb-2">SPORTZONE</h2>
          <p className="text-sm">
            Nepal's sports facility for basketball, pickleball & taekwondo.
          </p>
        </div>

        <div>
          <h3 className="text-white mb-3">Links</h3>
          {LINKS.map(({ to, label }) => (
            <Link key={to} to={to} className="block text-sm mb-1 hover:text-white">
              {label}
            </Link>
          ))}
        </div>

        <div>
          <h3 className="text-white mb-3">Payment</h3>
          <p className="text-sm">Cash on arrival</p>
        </div>
      </div>

      <div className="text-center text-xs mt-10 border-t border-white/10 pt-4">
        © {new Date().getFullYear()} SportZone Nepal
      </div>
    </footer>
  );
}

export default function PublicLayout({ children }) {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      
      {/* ✅ Prevent content hiding under navbar */}
      <main className="flex-1 pt-[68px]">{children}</main>
      
      <Footer />
    </div>
  );
}