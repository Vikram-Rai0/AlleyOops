import { useState, useEffect, useRef } from "react";
import { Link, useLocation } from "react-router-dom";
import { Menu, X, ChevronDown } from "lucide-react";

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

/* ─── Training sub-links ─────────────────────────────────────── */
const trainingLinks = [
  { label: "Basketball", href: "/basketball" },
  { label: "Pickleball", href: "/pickleball" },
  { label: "Taekwondo", href: "/taekwondo" },
];

const links = [
  { label: "Home", href: "/#home" },
  { label: "Book", href: "/book" },
  { label: "Availability", href: "/#availability" },
  { label: "Sports", href: "/#sports" },
  { label: "Location", href: "/#location" },
];

/* ─── Training Dropdown (desktop) ───────────────────────────── */
function TrainingDropdown() {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  // Close on outside click
  useEffect(() => {
    const handler = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  // Close on Escape
  useEffect(() => {
    const onKey = (e) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="true"
        className="inline-flex items-center gap-1 whitespace-nowrap rounded-md px-3 py-2
                   text-white/70 transition-colors duration-150
                   hover:bg-white/8 hover:text-white
                   focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/30"
      >
        Training
        <ChevronDown
          size={14}
          strokeWidth={2.5}
          aria-hidden="true"
          className={`transition-transform duration-200 ${open ? "rotate-180" : ""}`}
        />
      </button>

      {/* Dropdown panel */}
      <div
        className={[
          "flex justify-center",
          "absolute left-0 top-full z-50  w-40",
          "rounded-md border border-white/10 bg-[#1e1e2e]",
          "shadow-[0_8px_32px_rgba(0,0,0,0.45)] backdrop-blur-xl",
          "transition-all duration-200 origin-top",
          open
            ? "opacity-100 scale-y-100 pointer-events-auto translate-y-0"
            : "opacity-0 scale-y-95 pointer-events-none -translate-y-1",
        ].join(" ")}
        role="menu"
      >
        <div className="p-1.5 space-y-0.5">
          {trainingLinks.map((t) => (
            <Link
              key={t.label}
              to={t.href}
              role="menuitem"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2 border-white  px- py-2
                         text-sm font-medium text-white/75
                         transition-colors duration-150
                         hover:bg-white/8  hover:text-white"
            >
              {t.label}
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ─── Navbar ──────────────────────────────────────────────────── */
export default function Navbar() {
  const [open, setOpen] = useState(false);
  const [mobileTrainingOpen, setMobileTrainingOpen] = useState(false);
  const loc = useLocation();
  const drawerRef = useRef(null);

  // Close on route change
  useEffect(() => {
    setOpen(false);
    setMobileTrainingOpen(false);
  }, [loc.pathname]);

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
          "border-b border-white/10 bg-[#181825] shadow-elevated backdrop-blur-xl",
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
            {/* Training dropdown (desktop only) */}
            <TrainingDropdown />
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

          {/* Hamburger — mobile only */}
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
              ? <X size={20} strokeWidth={2} aria-hidden="true" />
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

          {/* Training accordion (mobile) */}
          <div>
            <button
              onClick={() => setMobileTrainingOpen((v) => !v)}
              aria-expanded={mobileTrainingOpen}
              className="flex min-h-[48px] w-full items-center justify-between rounded-xl px-4 py-3
                         text-sm font-medium text-white/70
                         transition-colors duration-150
                         hover:bg-white/6 hover:text-white"
            >
              Training
              <ChevronDown
                size={14}
                strokeWidth={2.5}
                aria-hidden="true"
                className={` backdrop:transition-transform duration-200 ${mobileTrainingOpen ? "rotate-180" : ""}`}
              />
            </button>

            {/* Sub-items */}
            <div
              className={[
                "overflow-hidden transition-all duration-300",
                mobileTrainingOpen ? "max-h-48 opacity-100" : "max-h-0 opacity-0",
              ].join(" ")}
            >
              <div className="ml-4 space-y-0.5 border-l border-white/10 pl-3 pb-1">
                {trainingLinks.map((t) => (
                  <Link
                    key={t.label}
                    to={t.href}
                    onClick={() => setOpen(false)}
                    className="flex min-h-[44px] items-center gap-2.5 rounded-lg px-3 py-2.5
                               text-sm font-medium text-white/60
                               transition-colors duration-150
                               hover:bg-white/6 hover:text-white"
                  >
                    <span className="text-base" aria-hidden="true">{t.emoji}</span>
                    {t.label}
                  </Link>
                ))}
              </div>
            </div>
          </div>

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