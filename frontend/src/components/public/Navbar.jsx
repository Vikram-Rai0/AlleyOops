// src/components/public/Navbar.jsx
import { useState, useEffect, useRef } from "react";
import { Link, useLocation } from "react-router-dom";
import { Menu, X } from "lucide-react";

/* ─── Shared logo ────────────────────────────────────────────── */
export function SZLogo({ dark = false }) {
  return (
    <div className="flex items-center gap-2.5">
      <div
        className="flex h-8 w-8 flex-shrink-0 items-center justify-center
                   rounded bg-crimson shadow-cta"
      >
        <span className="font-display text-sm font-bold leading-none tracking-widest text-white">
          SZ
        </span>
      </div>
      <span
        className={[
          "font-display text-lg leading-none tracking-wider xs:text-xl",
          dark ? "text-charcoal" : "text-white",
        ].join(" ")}
      >
        ALLEYOOPS
      </span>
    </div>
  );
}

const links = [
  { label: "Home",         href: "/#home"         },
  { label: "Book",         href: "/book"           },
  { label: "Availability", href: "/#availability"  },
  { label: "Sports",       href: "/#sports"        },
  { label: "Taekwondo",    href: "/taekwondo"      },
  { label: "Location",     href: "/#location"      },
];

/* ─── Navbar ──────────────────────────────────────────────────── */
export default function Navbar() {
  const [open, setOpen]         = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const loc                     = useLocation();
  const drawerRef               = useRef(null);

  // Close on route change
  useEffect(() => setOpen(false), [loc.pathname]);

  // Scroll detection
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Lock body scroll while drawer is open
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [open]);

  // Focus the drawer panel when it opens (accessibility)
  useEffect(() => {
    if (open) drawerRef.current?.focus();
  }, [open]);

  // Close on Escape
  useEffect(() => {
    const onKey = (e) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  return (
    <>
      <nav
        aria-label="Main navigation"
        className={[
          "fixed inset-x-0 top-0 z-50 transition-all duration-300",
          scrolled
            ? "border-b border-white/10 bg-[#181825]/95 shadow-elevated backdrop-blur-xl"
            : "border-b border-transparent bg-[#181825]/80 backdrop-blur-md",
        ].join(" ")}
      >
        <div
          className="mx-auto flex h-16 max-w-7xl items-center justify-between
                     px-4 sm:px-6 lg:px-10"
        >
          {/* Logo */}
          <Link to="/" aria-label="SportZone home">
            <SZLogo />
          </Link>

          {/* Desktop links — hidden below md */}
          <div className="hidden items-center gap-1 text-sm font-medium md:flex lg:gap-1.5">
            {links.map((l) => (
              <a
                key={l.label}
                href={l.href}
                className="whitespace-nowrap rounded-md px-3 py-2
                           text-white/70 transition-colors duration-150
                           hover:bg-white/8 hover:text-white"
              >
                {l.label}
              </a>
            ))}
          </div>

          {/* CTA — desktop */}
          <Link
            to="/book"
            className="hidden whitespace-nowrap rounded-md bg-crimson px-5 py-2.5
                       text-sm font-semibold text-white shadow-lg
                       transition-all duration-150
                       hover:-translate-y-px hover:bg-crimson-dark hover:shadow-xl-hover
                       active:translate-y-0 md:inline-flex md:items-center md:gap-2"
          >
            Book a Court
          </Link>

          {/* Hamburger — mobile only, 44 × 44 touch target */}
          <button
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label={open ? "Close menu" : "Open menu"}
            className="flex h-11 w-11 items-center justify-center rounded-lg
                       text-white transition-colors duration-150
                       hover:bg-white/10
                       focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/30
                       md:hidden"
          >
            {open
              ? <X    size={20} strokeWidth={2} aria-hidden="true" />
              : <Menu size={20} strokeWidth={2} aria-hidden="true" />
            }
          </button>
        </div>
      </nav>

      {/* ── Mobile drawer overlay ─────────────────────────────── */}
      <div
        aria-hidden="true"
        onClick={() => setOpen(false)}
        className={[
          "fixed inset-0 z-40 bg-black/60 backdrop-blur-sm",
          "transition-opacity duration-300 md:hidden",
          open
            ? "opacity-100 pointer-events-auto"
            : "opacity-0 pointer-events-none",
        ].join(" ")}
      />

      {/* ── Mobile drawer panel ───────────────────────────────── */}
      <div
        id="mobile-menu"
        ref={drawerRef}
        role="dialog"
        aria-modal="true"
        aria-label="Mobile navigation"
        tabIndex={-1}
        className={[
          "fixed inset-x-0 top-16 z-50 md:hidden",
          "border-b border-white/10 bg-[#181825]",
          "transition-all duration-300 ease-out-expo",
          "focus-visible:outline-none",
          open
            ? "pointer-events-auto translate-y-0 opacity-100"
            : "pointer-events-none -translate-y-3 opacity-0",
        ].join(" ")}
      >
        <div className="mx-auto max-w-7xl space-y-0.5 px-4 py-3 sm:px-6">
          {links.map((l) => (
            <a
              key={l.label}
              href={l.href}
              onClick={() => setOpen(false)}
              className="flex min-h-[48px] items-center rounded-xl px-4 py-3
                         text-sm font-medium text-white/70
                         transition-colors duration-150
                         hover:bg-white/6 hover:text-white"
            >
              {l.label}
            </a>
          ))}

          {/* CTA — mobile, full-width */}
          <div className="pb-2 pt-2">
            <Link
              to="/book"
              onClick={() => setOpen(false)}
              className="flex min-h-[52px] w-full items-center justify-center
                         rounded-xl bg-crimson px-4 py-3.5
                         text-sm font-semibold text-white shadow-cta
                         transition-all duration-150
                         hover:bg-crimson-dark"
            >
              Book a Court
            </Link>
          </div>
        </div>
      </div>
    </>
  );
}