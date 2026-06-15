import { useState, useEffect, useRef } from "react";
import { Link, useLocation } from "react-router-dom";
import { Menu, X, ChevronDown } from "lucide-react";
import AlleyOopsLogo from "../AlleyOopsLogo";

const trainingLinks = [
  {
    label: "Basketball",
    href: "/basketball",
    description: "Skills, drills & court time",
    icon: "🏀",
  },
  {
    label: "Pickleball",
    href: "/pickleball",
    description: "Beginner to advanced play",
    icon: "🏓",
  },
  {
    label: "Taekwondo",
    href: "/taekwondo",
    description: "Discipline, kicks & forms",
    icon: "🥋",
  },
];

const navLinks = [
  { label: "Home", href: "/" },
  { label: "Book", href: "/book" },
  { label: "Availability", href: "/#availability" },
  { label: "Gallery", href: "/gallery" },
  { label: "About", href: "/about" },
];

/* ─── NavLink — desktop pill with sliding underline ─────────── */
function NavLink({ label, href, isActive }) {
  const isHash = href.startsWith("/#");
  const Tag = isHash ? "a" : Link;
  const props = isHash ? { href } : { to: href };

  return (
    <Tag
      {...props}
      className={[
        "nav-link group relative inline-flex items-center px-3.5 py-2 text-[14.5px] font-medium",
        "rounded-md transition-colors duration-150",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-crimson/40",
        isActive ? "text-white" : "text-white/70 hover:text-white",
      ].join(" ")}
    >
      {label}
      {/* sliding underline */}
      <span
        aria-hidden="true"
        className={[
          "absolute bottom-0.5 left-3 right-3 h-px rounded-full",
          "bg-crimson origin-left transition-transform duration-250 ease-out",
          isActive ? "scale-x-100" : "scale-x-0 group-hover:scale-x-100",
        ].join(" ")}
      />
    </Tag>
  );
}

/* ─── Training Dropdown — hover-triggered ────────────────────── */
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
      {/* Trigger button */}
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
        {/* sliding underline */}
        <span
          aria-hidden="true"
          className={[
            "absolute bottom-0.5 left-3 right-6 h-px rounded-full",
            "bg-crimson origin-left transition-transform duration-250 ease-out",
            isActive ? "scale-x-100" : "scale-x-0 group-hover:scale-x-100",
          ].join(" ")}
        />
      </button>

      {/* Dropdown panel */}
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
            "bg-[#1a1a2e]/95 backdrop-blur-2xl",
            "shadow-[0_16px_48px_rgba(0,0,0,0.6),0_2px_8px_rgba(0,0,0,0.3)]",
            "overflow-hidden",
          ].join(" ")}
        >
          {/* Header */}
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
  const drawerRef = useRef(null);

  const isTrainingActive = trainingLinks.some((t) => loc.pathname === t.href);

  /* Scroll detection */
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setOpen(false);
    setMobileTrainingOpen(false);
  }, [loc.pathname]);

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

  return (
    <>
      <nav
        aria-label="Main navigation"
        style={{ paddingTop: "env(safe-area-inset-top)" }}
        className={[
          "fixed inset-x-0 top-0 z-50 transition-all duration-300",
          scrolled
            /* Elevated: deeper blur, denser bg, three-layer shadow for depth */
            ? [
              "border-b border-white/[0.09]",
              "bg-[#0d0d1c]/97 backdrop-blur-2xl",
              /* Layer 1: bright 1px highlight just below border */
              /* Layer 2: tight ambient glow */
              /* Layer 3: wide soft depth shadow */
              "shadow-[0_1px_0_rgba(255,255,255,0.06),0_4px_20px_rgba(0,0,0,0.5),0_12px_40px_rgba(0,0,0,0.25)]",
            ].join(" ")
            /* At top: lighter, more page-integrated */
            : [
              "border-b border-white/[0.05]",
              "bg-[#0d0d1c]/80 backdrop-blur-xl",
            ].join(" "),
        ].join(" ")}
      >
        <div className="mx-auto flex h-[70px] max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-10">
          {/* Logo */}
          <Link
            to="/"
            aria-label="AlleyOops home"
            className="flex-shrink-0 rounded-lg transition-opacity duration-150 hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-crimson/40"
          >
            <AlleyOopsLogo width={30} height={30} />
          </Link>

          {/* Desktop nav */}
          <div className="hidden md:flex items-center gap-0 text-sm">
            {navLinks.map((l) => (
              <NavLink
                key={l.label}
                label={l.label}
                href={l.href}
                isActive={
                  l.href === "/"
                    ? loc.pathname === "/"
                    : loc.pathname === l.href
                }
              />
            ))}
            <TrainingDropdown isActive={isTrainingActive} />
          </div>

          {/* Right side — CTA + hamburger */}
          <div className="flex items-center gap-2">
            {/* CTA — visible md+ */}
            <Link
              to="/book"
              className={[
                "hidden md:inline-flex items-center gap-2",
                "whitespace-nowrap rounded-lg bg-crimson",
                "px-4 py-[9px] text-[13px] font-semibold text-white",
                "shadow-[0_2px_12px_rgba(220,20,60,0.35)]",
                "transition-all duration-150",
                "hover:-translate-y-px hover:bg-crimson-dark hover:shadow-[0_4px_16px_rgba(220,20,60,0.45)]",
                "active:translate-y-0 active:shadow-sm",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-crimson/50 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0d0d1c]",
              ].join(" ")}
            >
              Book a Court
            </Link>

            {/* Hamburger — mobile only */}
            <button
              onClick={() => setOpen((v) => !v)}
              aria-expanded={open}
              aria-controls="mobile-menu"
              aria-label={open ? "Close menu" : "Open menu"}
              className={[
                "flex h-10 w-10 items-center justify-center rounded-lg",
                "text-white/60 transition-colors duration-150",
                "hover:bg-white/[0.07] hover:text-white",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/25 md:hidden",
              ].join(" ")}
            >
              {open ? (
                <X size={19} strokeWidth={2} aria-hidden="true" />
              ) : (
                <Menu size={19} strokeWidth={2} aria-hidden="true" />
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
          "fixed inset-0 z-40 bg-black/90 backdrop-blur-[5px]",
          "transition-opacity duration-250 md:hidden",
          open
            ? "opacity-100 pointer-events-auto"
            : "opacity-0 pointer-events-none",
        ].join(" ")}
      />

      {/* Mobile drawer */}
      <div
        id="mobile-menu"
        ref={drawerRef}
        role="dialog"
        aria-modal="true"
        aria-label="Mobile navigation"
        tabIndex={-1}
        style={{ top: "calc(70px + env(safe-area-inset-top))" }}
        className={[
          "fixed inset-x-0 z-50 md:hidden",
          "border-b border-white/[0.07]",
          "bg-[#0d0d1c]/98 backdrop-blur-2xl",
          "shadow-[0_8px_32px_rgba(0,0,0,0.5),0_2px_8px_rgba(0,0,0,0.3)]",
          "transition-all duration-250 ease-out focus-visible:outline-none",
          open
            ? "pointer-events-auto translate-y-0 opacity-100"
            : "pointer-events-none -translate-y-2 opacity-0",
        ].join(" ")}
      >
        <div className="mx-auto max-w-7xl px-4 py-3 sm:px-6">
          {/* Main links */}
          <div className="space-y-0.5">
            {navLinks.map((l) => {
              const isHash = l.href.startsWith("/#");
              const Tag = isHash ? "a" : Link;
              const props = isHash ? { href: l.href } : { to: l.href };
              const isActive =
                l.href === "/" ? loc.pathname === "/" : loc.pathname === l.href;

              return (
                <Tag
                  key={l.label}
                  {...props}
                  onClick={() => setOpen(false)}
                  className={[
                    "flex min-h-[46px] items-center justify-between rounded-xl px-4 py-2.5",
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
                </Tag>
              );
            })}

            {/* Training accordion */}
            <div>
              <button
                onClick={() => setMobileTrainingOpen((v) => !v)}
                aria-expanded={mobileTrainingOpen}
                className={[
                  "flex min-h-[46px] w-full items-center justify-between rounded-xl px-4 py-2.5",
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

              {/* Training sub-links */}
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
                        "flex min-h-[48px] items-center gap-3 rounded-lg px-3 py-2.5",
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

          {/* Divider */}
          <div className="my-3 border-t border-white/[0.06]" />

          {/* CTA — mobile */}
          <div className="pb-safe pb-3">
            <Link
              to="/book"
              onClick={() => setOpen(false)}
              className={[
                "flex min-h-[50px] w-full items-center justify-center gap-2",
                "rounded-xl bg-crimson px-4 py-3",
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