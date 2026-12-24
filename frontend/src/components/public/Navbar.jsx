import { useState, useEffect, useRef } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ArrowRight, Menu, X, ChevronDown } from "lucide-react";
import AlleyOopsLogo from "../AlleyOopsLogo";

const trainingLinks = [
  {
    label: "Basketball",
    href: "/basketball",
    description: "Skills, drills & court time",
    icon: "",
  },
  {
    label: "Pickleball",
    href: "/pickleball",
    description: "Beginner to advanced play",
    icon: "",
  },
  {
    label: "Taekwondo",
    href: "/taekwondo",
    description: "Discipline, kicks & forms",
    icon: "",
  },
];

const navLinks = [
  { label: "Home", href: "/" },
  { label: "Book", href: "/book" },
  { label: "Availability", href: "/", hash: "availability" },
  { label: "Gallery", href: "/gallery" },
];

function navigateToSection(hash, location, navigate) {
  const hashPath = `#${hash}`;
  if (location.pathname === "/" && location.hash === hashPath) {
    document.getElementById(hash)?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
    return;
  }

  navigate(`/${hashPath}`, { replace: location.pathname === "/" });
}

/* ─── useHideOnScroll ─────────────────────────────────────────
   Hides the navbar while the user scrolls down, reveals it again
   on any upward scroll. Always visible within `topOffset` px of
   the very top (this also absorbs iOS rubber-band overscroll,
   which would otherwise register as a spurious "scroll down").
   Pass `disabled` to force the navbar to stay visible — used here
   while the mobile drawer is open, so closing it never requires
   first scrolling up to find the hamburger button again.
──────────────────────────────────────────────────────────────── */
function useHideOnScroll({ threshold = 8, topOffset = 12, disabled = false } = {}) {
  const [hidden, setHidden] = useState(false);
  const lastY = useRef(0);
  const ticking = useRef(false);

  useEffect(() => {
    lastY.current = window.scrollY;
  }, []);

  useEffect(() => {
    if (disabled) {
      const timeout = setTimeout(() => setHidden(false), 0);
      return () => clearTimeout(timeout);
    }

    const onScroll = () => {
      if (ticking.current) return;
      ticking.current = true;

      requestAnimationFrame(() => {
        const y = window.scrollY;
        const delta = y - lastY.current;

        if (y <= topOffset) {
          setHidden(false);
        } else if (Math.abs(delta) > threshold) {
          setHidden(delta > 0); // scrolling down → hide, scrolling up → show
        }

        lastY.current = y;
        ticking.current = false;
      });
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [disabled, threshold, topOffset]);

  return hidden;
}

/* ─── NavLink — desktop pill with sliding underline ─────────── */
function NavLink({ label, href, hash, isActive }) {
  const navigate = useNavigate();
  const loc = useLocation();

  const handleClick = (e) => {
    if (!hash) return;
    e.preventDefault();
    navigateToSection(hash, loc, navigate);
  };

  return (
    <Link
      to={href}
      onClick={handleClick}
      className={[
        "nav-link group relative inline-flex items-center px-3.5 py-2 text-[14.5px] font-medium",
        "rounded-md transition-colors duration-150",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-crimson/40",
        isActive ? "text-white" : "text-white/70 hover:text-white",
      ].join(" ")}
    >
      {label}
      <span
        aria-hidden="true"
        className={[
          "absolute bottom-0.5 left-3 right-3 h-px rounded-full",
          "bg-crimson origin-left transition-transform duration-250 ease-out",
          isActive ? "scale-x-100" : "scale-x-0 group-hover:scale-x-100",
        ].join(" ")}
      />
    </Link>
  );
}

/* ─── Training Dropdown — hover-triggered (desktop only) ─────── */
function TrainingDropdown({ isActive }) {
  const [open, setOpen] = useState(false);
  const timeoutRef = useRef(null);
  const wrapRef = useRef(null);

  const show = () => {
    clearTimeout(timeoutRef.current);
    setOpen(true);
  };

  const hide = () => {
    timeoutRef.current = setTimeout(() => setOpen(false), 120);
  };

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      clearTimeout(timeoutRef.current);
    };
  }, []);

  return (
    <div
      ref={wrapRef}
      className="relative"
      onMouseEnter={show}
      onMouseLeave={hide}
    >
      <button
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="true"
        className={[
          "nav-link group relative inline-flex items-center gap-1 px-3.5 py-2",
          "text-[14.5px] font-medium rounded-md",
          "transition-colors duration-150",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-crimson/40",
          isActive || open ? "text-white" : "text-white/70 hover:text-white",
        ].join(" ")}
      >
        Training
        <ChevronDown
          size={13}
          strokeWidth={2.5}
          aria-hidden="true"
          className={`flex-shrink-0 transition-transform duration-200 ${open ? "rotate-180" : ""}`}
        />
        <span
          aria-hidden="true"
          className={[
            "absolute bottom-0.5 left-3 right-6 h-px rounded-full",
            "bg-crimson origin-left transition-transform duration-250 ease-out",
            isActive ? "scale-x-100" : "scale-x-0 group-hover:scale-x-100",
          ].join(" ")}
        />
      </button>

      <div
        role="menu"
        aria-label="Training programs"
        className={[
          "absolute right-0 top-full pt-2 z-50 w-60",
          "transition-all duration-200 origin-top-right",
          open
            ? "opacity-100 scale-100 translate-y-0 pointer-events-auto"
            : "opacity-0 scale-95 -translate-y-1 pointer-events-none",
        ].join(" ")}
      >
        <div
          className={[
            "rounded-xl border border-white/[0.08]",
            "bg-[#1a1a2e]",
            "shadow-[0_16px_48px_rgba(0,0,0,0.6),0_2px_8px_rgba(0,0,0,0.3)]",
            "overflow-hidden",
          ].join(" ")}
        >
          <div className="px-3.5 pb-1.5 pt-3">
            <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-white/30">
              Training Programs
            </p>
          </div>

          <div className="p-1.5 space-y-0.5">
            {trainingLinks.map((t) => (
              <Link
                key={t.label}
                to={t.href}
                role="menuitem"
                onClick={() => setOpen(false)}
                className={[
                  "group/item flex items-center gap-3 rounded-lg px-3 py-2.5",
                  "transition-colors duration-150 hover:bg-white/[0.06]",
                ].join(" ")}
              >
                <span className="text-lg leading-none select-none">
                  {t.icon}
                </span>
                <div>
                  <p className="text-[13px] font-medium text-white/80 group-hover/item:text-white transition-colors duration-150 leading-snug">
                    {t.label}
                  </p>
                  <p className="text-[11.5px] text-white/35 leading-snug mt-0.5">
                    {t.description}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ─── Navbar ──────────────────────────────────────────────────── */
export default function Navbar() {
  const [open, setOpen] = useState(false);
  const [mobileTrainingOpen, setMobileTrainingOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const loc = useLocation();
  const navigate = useNavigate();
  const drawerRef = useRef(null);

  const isTrainingActive = trainingLinks.some((t) => loc.pathname === t.href);

  // Auto-hide on mobile only — disabled (forced visible) while the
  // mobile drawer is open. The md:translate-y-0 override in the
  // className below keeps desktop always-visible regardless of this.
  const hidden = useHideOnScroll({ disabled: open });

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const timeout = setTimeout(() => {
      setOpen(false);
      setMobileTrainingOpen(false);
    }, 0);
    return () => clearTimeout(timeout);
  }, [loc.pathname]);

  useEffect(() => {
    const hash = loc.hash.slice(1);
    if (loc.pathname !== "/" || !hash) return;

    document.getElementById(hash)?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  }, [loc.pathname, loc.hash]);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  useEffect(() => {
    if (open) drawerRef.current?.focus();
  }, [open]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  const handleHashClick = (e, l) => {
    if (!l.hash) return;
    e.preventDefault();
    setOpen(false);
    navigateToSection(l.hash, loc, navigate);
  };

  return (
    <>
      {/* ── Status-bar color strip ───────────────────────────────
          Stays fixed and visible at all times, independent of the
          nav's hide/show state. Without this, translating the full
          navbar off-screen on mobile would expose the page's own
          background color in the iOS safe-area-inset-top zone for
          a moment, instead of staying dark to match the brand.
          Height is 0 on devices with no safe-area inset, so this
          is a no-op everywhere except notched iPhones.
      ──────────────────────────────────────────────────────────── */}
      <div
        aria-hidden="true"
        style={{ height: "env(safe-area-inset-top, 0px)", pointerEvents: "none" }}
        className="fixed inset-x-0 top-0 z-[60] bg-[#0D0F14]"
      />

      {/* ── Fixed navbar ────────────────────────────────────────
          Mobile (< md): auto-hides on scroll-down, reappears on
            scroll-up, via the `hidden` state from useHideOnScroll.
            Height is compact — h-14 (56px), Material's standard
            mobile app-bar height.
          Desktop (md+): always visible (md:translate-y-0 overrides
            the hide state), full h-[70px] height, unchanged from
            before.
          paddingTop/Left/Right: safe-area insets for iOS status bar
            and landscape notch, same as before.
      ────────────────────────────────────────────────────────── */}
      <nav
        aria-label="Main navigation"
        style={{
          paddingTop: "env(safe-area-inset-top)",
          paddingLeft: "env(safe-area-inset-left)",
          paddingRight: "env(safe-area-inset-right)",
        }}
        className={[
          "fixed inset-x-0 top-0 z-50 transition-all duration-300 ease-out",
          "bg-[#101116]/95 backdrop-blur-xl border-b border-white/[0.07]",
          hidden ? "-translate-y-full md:translate-y-0" : "translate-y-0",
          scrolled
            ? "shadow-[0_4px_20px_rgba(0,0,0,0.5),0_12px_40px_rgba(0,0,0,0.25)]"
            : "",
        ].join(" ")}
      >
        {/* h-14 (56px) on mobile, h-[70px] on desktop — must stay in
            sync with --navbar-h in index.css */}
        <div className="mx-auto flex h-14 md:h-[70px] max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-10">
          {/* Logo */}
          <Link
            to="/"
            aria-label="AlleyOops home"
            className="group flex flex-shrink-0 items-center gap-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/30"
          >
            <span className="grid h-9 w-9 place-items-center rounded-lg border border-white/10 bg-white/[0.05] transition-colors group-hover:border-white/20 group-hover:bg-white/[0.08]">
              <AlleyOopsLogo width={28} height={28} />
            </span>
            <span className="hidden leading-none lg:block">
              <span className="block font-display text-lg tracking-[0.08em] text-white">
                ALLEY OOPS
              </span>
              <span className="mt-1 block text-[8px] font-bold uppercase tracking-[0.26em] text-white/40">
                Sports Facility
              </span>
            </span>
          </Link>

          {/* Desktop nav */}
          <div className="hidden md:flex items-center gap-0 text-sm">
            {navLinks.map((l) => (
              <NavLink
                key={l.label}
                label={l.label}
                href={l.href}
                hash={l.hash}
                isActive={
                  l.href === "/"
                    ? loc.pathname === "/" && !l.hash
                    : loc.pathname === l.href
                }
              />
            ))}
            <TrainingDropdown isActive={isTrainingActive} />
          </div>

          {/* Right side — CTA + hamburger */}
          <div className="flex items-center gap-2">
            {/* Desktop CTA — full pill */}
            <Link
              to="/book"
              className={[
                "hidden md:inline-flex items-center gap-2",
                "whitespace-nowrap rounded-lg bg-crimson",
                "px-4 py-2.5 text-[13px] font-semibold text-white",
                "shadow-[0_4px_16px_rgba(200,52,26,0.28)]",
                "transition-all duration-150",
                "hover:-translate-y-px hover:bg-crimson-dark hover:shadow-[0_6px_20px_rgba(200,52,26,0.38)]",
                "active:translate-y-0 active:shadow-sm",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-crimson/50 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0d0d1c]",
              ].join(" ")}
            >
              Book a Court
              <ArrowRight size={14} strokeWidth={2.5} aria-hidden="true" />
            </Link>



            <button
              onClick={() => setOpen((v) => !v)}
              aria-expanded={open}
              aria-controls="mobile-menu"
              aria-label={open ? "Close menu" : "Open menu"}
              className={[
                // h-11 w-11 = 44px — Apple HIG / WCAG 2.5.5 minimum touch target
                "flex h-11 w-11 items-center justify-center rounded-xl",
                "text-white/60 transition-colors duration-150",
                "hover:bg-white/[0.07] hover:text-white",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/25 md:hidden",
              ].join(" ")}
            >
              {open ? (
                <X size={18} strokeWidth={2} aria-hidden="true" />
              ) : (
                <Menu size={18} strokeWidth={2} aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </nav>

      {/* Mobile backdrop */}
      <div
        aria-hidden="true"
        onClick={() => setOpen(false)}
        className={[
          "fixed inset-0 z-40 bg-black/85",
          "transition-opacity duration-250 md:hidden",
          open
            ? "opacity-100 pointer-events-auto"
            : "opacity-0 pointer-events-none",
        ].join(" ")}
      />

      {/* ── Mobile drawer ────────────────────────────────────────
          top: var(--navbar-h)
            → 56px + safe-area-inset-top on mobile, 70px + inset on
              desktop (never actually shown at md+ widths).
            → Defined in index.css with a 768px media query.
          Note: opening the drawer forces the navbar visible (via
          the `disabled: open` flag on useHideOnScroll above), so
          the drawer's top offset always lines up correctly.
      ────────────────────────────────────────────────────────── */}
      <div
        id="mobile-menu"
        ref={drawerRef}
        role="dialog"
        aria-modal="true"
        aria-label="Mobile navigation"
        tabIndex={-1}
        style={{ top: "var(--navbar-h)" }}
        className={[
          "fixed inset-x-0 z-50 md:hidden",
          "border-b border-white/[0.07]",
          "bg-[#0d0d1c]",
          "shadow-[0_8px_32px_rgba(0,0,0,0.5),0_2px_8px_rgba(0,0,0,0.3)]",
          "transition-all duration-250 ease-out focus-visible:outline-none",
          open
            ? "pointer-events-auto translate-y-0 opacity-100"
            : "pointer-events-none -translate-y-2 opacity-0",
        ].join(" ")}
      >
        <div className="mx-auto max-w-7xl px-4 py-2 sm:px-6">
          <div className="space-y-0.5">
            {navLinks.map((l) => {
              const isActive =
                l.href === "/"
                  ? loc.pathname === "/" && !l.hash
                  : loc.pathname === l.href;

              return (
                <Link
                  key={l.label}
                  to={l.href}
                  onClick={(e) => handleHashClick(e, l) || setOpen(false)}
                  className={[
                    "flex min-h-[44px] items-center justify-between rounded-xl px-4 py-2",
                    "text-[13.5px] font-medium transition-colors duration-150",
                    "hover:bg-white/[0.05] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-crimson/30",
                    isActive
                      ? "text-white bg-white/[0.04]"
                      : "text-white/60 hover:text-white",
                  ].join(" ")}
                >
                  {l.label}
                  {isActive && (
                    <span className="h-1.5 w-1.5 rounded-full bg-crimson" />
                  )}
                </Link>
              );
            })}

            {/* Training accordion */}
            <div>
              <button
                onClick={() => setMobileTrainingOpen((v) => !v)}
                aria-expanded={mobileTrainingOpen}
                className={[
                  "flex min-h-[44px] w-full items-center justify-between rounded-xl px-4 py-2",
                  "text-[13.5px] font-medium transition-colors duration-150",
                  "hover:bg-white/[0.05] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-crimson/30",
                  isTrainingActive || mobileTrainingOpen
                    ? "text-white bg-white/[0.04]"
                    : "text-white/70 hover:text-white",
                ].join(" ")}
              >
                Training
                <div className="flex items-center gap-2">
                  {isTrainingActive && (
                    <span className="h-1.5 w-1.5 rounded-full bg-crimson" />
                  )}
                  <ChevronDown
                    size={13}
                    strokeWidth={2.5}
                    aria-hidden="true"
                    className={`transition-transform duration-200 ${mobileTrainingOpen ? "rotate-180" : ""}`}
                  />
                </div>
              </button>

              <div
                className={[
                  "overflow-hidden transition-all duration-300 ease-out",
                  mobileTrainingOpen
                    ? "max-h-64 opacity-100"
                    : "max-h-0 opacity-0",
                ].join(" ")}
              >
                <div className="ml-3 mt-0.5 space-y-0.5 border-l border-white/[0.08] pl-3 pb-1">
                  {trainingLinks.map((t) => (
                    <Link
                      key={t.label}
                      to={t.href}
                      onClick={() => setOpen(false)}
                      className={[
                        "flex min-h-[44px] items-center gap-3 rounded-lg px-3 py-2",
                        "text-[13px] font-medium transition-colors duration-150",
                        "hover:bg-white/[0.05] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-crimson/30",
                        loc.pathname === t.href
                          ? "text-white"
                          : "text-white/70 hover:text-white",
                      ].join(" ")}
                    >
                      <span className="text-base leading-none">{t.icon}</span>
                      <div>
                        <p className="leading-snug">{t.label}</p>
                        <p className="text-[11px] text-white/50 leading-snug mt-0.5">
                          {t.description}
                        </p>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="my-2 border-t border-white/[0.06]" />

          {/* ── Book CTA ──────────────────────────────────────────
              max(12px, env(safe-area-inset-bottom)):
                → iPhone with home indicator: ~34px bottom padding
                → Devices without home indicator: 12px
          ────────────────────────────────────────────────────── */}
          <div style={{ paddingBottom: "max(12px, env(safe-area-inset-bottom))" }}>
            <Link
              to="/book"
              onClick={() => setOpen(false)}
              className={[
                "flex min-h-[48px] w-full items-center justify-center gap-2",
                "rounded-3xl bg-crimson px-4 py-3",
                "text-[13.5px] font-semibold text-white",
                "shadow-[0_2px_12px_rgba(220,20,60,0.3)]",
                "transition-all duration-150 hover:bg-crimson-dark active:scale-[0.99]",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-crimson/50",
              ].join(" ")}
            >
              Book a Court
            </Link>
          </div>
        </div>
      </div>
    </>
  );
}