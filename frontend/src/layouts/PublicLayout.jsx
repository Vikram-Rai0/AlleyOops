import { useState, useEffect } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";

const LINKS = [
  { to: "/", label: "Home", end: true },
  { to: "/about", label: "About", end: true },
  { to: "/sports", label: "Sports", end: false },
  { to: "/book-court", label: "Book", end: true },
  { to: "/contact", label: "Contact", end: true },
];

/* =========================================================
   NAVBAR
========================================================= */
function Navbar() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const loc = useLocation();

  useEffect(() => setOpen(false), [loc.pathname]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => (document.body.style.overflow = "");
  }, [open]);

  return (
    <nav
      className={`fixed inset-x-0 top-0 z-50 transition-all ${scrolled
          ? "glass border-b"
          : "bg-transparent"
        }`}
    >
      <div className="container-page h-[72px] flex items-center justify-between">

        {/* Logo */}
        <Link to="/" className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-primary flex items-center justify-center text-white font-bold shadow-cta">
            SZ
          </div>
          <span className="text-lg font-semibold text-foreground tracking-wide">
            SPORTZONE
          </span>
        </Link>

        {/* Desktop Nav */}
        <div className="hidden md:flex items-center gap-2">
          {LINKS.map(({ to, label, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `px-3 py-2 rounded-xl text-sm font-medium transition ${isActive
                  ? "bg-surface-3 text-foreground"
                  : "text-muted-foreground hover:text-foreground hover:bg-surface-2"
                }`
              }
            >
              {label}
            </NavLink>
          ))}
        </div>

        {/* CTA */}
        <Link to="/book-court" className="hidden md:inline-flex btn-cta text-sm">
          Book Court
        </Link>

        {/* Mobile Toggle */}
        <button
          onClick={() => setOpen(!open)}
          className="md:hidden text-foreground text-xl"
        >
          ☰
        </button>
      </div>

      {/* Overlay */}
      {open && (
        <div
          className="fixed inset-0 bg-black/40 backdrop-blur-sm z-40"
          onClick={() => setOpen(false)}
        />
      )}

      {/* Mobile Panel */}
      {open && (
        <div className="fixed inset-x-0 top-[72px] z-50 px-4 md:hidden">
          <div className="surface-elevated rounded-2xl p-4 space-y-2 animate-scale-in">

            {LINKS.map(({ to, label, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) =>
                  `block px-4 py-3 rounded-xl text-sm ${isActive
                    ? "bg-surface-3 text-foreground"
                    : "text-muted-foreground"
                  }`
                }
              >
                {label}
              </NavLink>
            ))}

            <Link to="/book-court" className="btn-cta w-full mt-2 text-center">
              Book Now
            </Link>
          </div>
        </div>
      )}
    </nav>
  );
}

/* =========================================================
   FOOTER
========================================================= */
function Footer() {
  return (
    <footer className="bg-gradient-dark text-muted-foreground">
      <div className="container-page py-16 grid md:grid-cols-3 gap-12">

        {/* Brand */}
        <div>
          <h2 className="text-xl font-semibold text-white mb-3">
            SPORTZONE
          </h2>
          <p className="text-sm leading-relaxed">
            Nepal’s modern sports facility for basketball, pickleball & taekwondo.
          </p>
        </div>

        {/* Links */}
        <div>
          <p className="label-eyebrow mb-3">Navigation</p>
          <div className="space-y-2">
            {LINKS.map(({ to, label }) => (
              <Link
                key={to}
                to={to}
                className="block text-sm hover:text-white transition"
              >
                {label}
              </Link>
            ))}
          </div>
        </div>

        {/* Info */}
        <div>
          <p className="label-eyebrow mb-3">Payment</p>
          <p className="text-sm">Cash on arrival</p>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="container-page py-5 text-xs text-center">
          © {new Date().getFullYear()} SportZone Nepal
        </div>
      </div>
    </footer>
  );
}

/* =========================================================
   LAYOUT
========================================================= */
export default function PublicLayout({ children }) {
  return (
    <div className="min-h-screen flex flex-col bg-background">

      <Navbar />

      <main className="flex-1 pt-[72px]">
        <div className="animate-fade-in">
          {children}
        </div>
      </main>

      <Footer />
    </div>
  );
}