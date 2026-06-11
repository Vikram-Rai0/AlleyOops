// src/layouts/PublicLayout.jsx

import { useState, useEffect, useRef } from "react";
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

  // ✅ hamburgerRef: used to return focus when panel closes (a11y)
  const hamburgerRef = useRef(null);

  /* Close on route change */
  useEffect(() => setOpen(false), [loc.pathname]);

  /* Scroll detection */
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  /* Lock body scroll when mobile panel open */
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [open]);

  /* Close panel on Escape + return focus to hamburger */
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape" && open) closePanel();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  // ✅ Centralised close: always returns focus to hamburger so
  //    keyboard/AT users aren't left stranded in a closed panel.
  const closePanel = () => {
    setOpen(false);
    hamburgerRef.current?.focus();
  };

  return (
    <>
      <nav
        role="navigation"
        aria-label="Main navigation"
        className={[
          "fixed inset-x-0 top-0 z-50",
          "transition-all duration-300 ease-out-expo",
          scrolled
            ? "glass border-b border-border/60 shadow-xs"
            : "bg-transparent",
        ].join(" ")}
        style={{ paddingTop: "env(safe-area-inset-top)" }}
      >
        {/*
          ✅ Removed conflicting `style={{ height: '68px' }}`.
             Nav already pads for safe-area-inset-top above; a fixed pixel
             height on the inner row fought that on notched phones.
             h-[68px] as a Tailwind class is equivalent but doesn't conflict.
        */}
        <div className="container-page flex h-[68px] items-center justify-between gap-4">

          {/* ── Logo ── */}
          <Link
            to="/"
            aria-label="SportZone home"
            className="flex flex-shrink-0 items-center gap-2.5 group no-tap"
          >
            <div
              className={[
                "w-9 h-9 rounded-xl flex items-center justify-center",
                "text-white font-bold text-sm tracking-wider",
                "bg-gradient-primary shadow-cta",
                "transition-transform duration-200 group-hover:scale-105 group-hover:shadow-cta-hover",
              ].join(" ")}
            >
              SZ
            </div>
            <span
              className={[
                "text-[15px] font-bold tracking-[0.06em] uppercase",
                scrolled ? "text-foreground" : "text-white",
                "transition-colors duration-300",
              ].join(" ")}
            >
              SportZone
            </span>
          </Link>

          {/* ── Desktop nav links ── */}
          <div className="hidden md:flex items-center gap-0.5">
            {LINKS.map(({ to, label, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) =>
                  [
                    "relative px-3.5 py-2 rounded-xl text-[13.5px] font-medium",
                    "transition-all duration-150 no-tap",
                    isActive
                      ? "bg-white/15 text-white font-semibold"
                      : scrolled
                        ? "text-muted-foreground hover:text-foreground hover:bg-surface-2"
                        : "text-white/80 hover:text-white hover:bg-white/10",
                  ].join(" ")
                }
              >
                {({ isActive }) => (
                  <>
                    {label}
                    {isActive && (
                      <span className="absolute bottom-1.5 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-primary animate-scale-in" />
                    )}
                  </>
                )}
              </NavLink>
            ))}
          </div>

          {/* ── Desktop CTA ── */}
          <Link
            to="/book-court"
            className="hidden md:inline-flex btn-cta text-sm px-5"
          >
            Book Court
          </Link>

          {/* ── Mobile hamburger ── */}
          <button
            ref={hamburgerRef}
            onClick={() => (open ? closePanel() : setOpen(true))}
            aria-expanded={open}
            aria-controls="mobile-nav-panel"
            aria-label={open ? "Close menu" : "Open menu"}
            className={[
              "md:hidden no-tap relative z-10",
              "w-10 h-10 flex flex-col items-center justify-center gap-1.5",
              "rounded-xl transition-colors duration-150",
              open
                ? "bg-white/15"
                : scrolled
                  ? "hover:bg-muted"
                  : "hover:bg-white/10",
            ].join(" ")}
          >
            <span
              className={[
                "block h-[2px] w-5 rounded-full transition-all duration-300",
                scrolled || open ? "bg-foreground" : "bg-white",
                open ? "translate-y-[7px] rotate-45" : "",
              ].join(" ")}
            />
            <span
              className={[
                "block h-[2px] rounded-full transition-all duration-200",
                scrolled || open ? "bg-foreground" : "bg-white",
                open ? "w-0 opacity-0" : "w-5",
              ].join(" ")}
            />
            <span
              className={[
                "block h-[2px] w-5 rounded-full transition-all duration-300",
                scrolled || open ? "bg-foreground" : "bg-white",
                open ? "-translate-y-[7px] -rotate-45" : "",
              ].join(" ")}
            />
          </button>
        </div>
      </nav>

      {/* ── Mobile overlay backdrop ── */}
      {/*
        ✅ backdrop-blur-sm removed from overlay: GPU compositor layer on
           low-end Android causes visible jank when toggling. Plain bg-black/50
           is imperceptible in quality and far cheaper.
      */}
      <div
        className={[
          "fixed inset-0 z-40 bg-black/50 md:hidden",
          "transition-opacity duration-300",
          open
            ? "opacity-100 pointer-events-auto"
            : "opacity-0 pointer-events-none",
        ].join(" ")}
        onClick={closePanel}
        aria-hidden="true"
      />

      {/* ── Mobile nav panel ── */}
      {/*
        ✅ inert={!open ? "" : undefined}
           Replaces relying on opacity-0 + pointer-events-none to hide from AT.
           `inert` blocks focus AND assistive-technology visibility atomically,
           so screen readers can't read the closed panel and Tab can't enter it.
           pointer-events-none is kept for the CSS transition — inert handles a11y.

        ✅ Removed unused panelRef (was declared, passed to div, never read).
      */}
      <div
        id="mobile-nav-panel"
        role="dialog"
        aria-modal="true"
        aria-label="Mobile navigation"
        inert={!open ? "" : undefined}
        className={[
          "fixed inset-x-3 z-50 md:hidden",
          "rounded-2xl surface-elevated overflow-hidden",
          "transition-all duration-300 ease-out-expo",
          open
            ? "opacity-100 translate-y-0 pointer-events-auto"
            : "opacity-0 -translate-y-3 pointer-events-none",
        ].join(" ")}
        style={{ top: "calc(76px + env(safe-area-inset-top))" }}
      >
        <div className="p-2">
          {LINKS.map(({ to, label, end }, i) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              style={{ animationDelay: open ? `${i * 45}ms` : "0ms" }}
              className={({ isActive }) =>
                [
                  "flex items-center justify-between px-4 py-3.5 rounded-xl",
                  "text-[15px] font-medium transition-colors duration-100",
                  open ? "animate-slide-in-left" : "",
                  isActive
                    ? "bg-primary/8 text-primary font-semibold"
                    : "text-foreground hover:bg-muted",
                ].join(" ")
              }
            >
              {({ isActive }) => (
                <>
                  {label}
                  {isActive && (
                    <span className="w-1.5 h-1.5 rounded-full bg-primary" />
                  )}
                </>
              )}
            </NavLink>
          ))}
        </div>

        <div className="px-3 pb-3">
          <Link
            to="/book-court"
            className="btn-cta w-full justify-center text-[15px]"
            onClick={closePanel}
          >
            Book a Court
          </Link>
        </div>

        <div className="px-5 py-3 border-t border-border/60 flex items-center justify-between">
          <span className="text-xs text-muted-foreground">7AM – 10PM daily</span>
          <span className="text-xs text-muted-foreground">Kathmandu, Nepal</span>
        </div>
      </div>
    </>
  );
}

/* =========================================================
   FOOTER
========================================================= */
function Footer() {
  const currentYear = new Date().getFullYear();

  const footerLinks = {
    navigate: LINKS,
    contact: [
      { label: "Lazimpat Marg, KTM 44600" },
      { label: "+977 1 4001234", href: "tel:+97714001234" },
      { label: "hello@sportzone.np", href: "mailto:hello@sportzone.np" },
    ],
    hours: [
      { label: "Monday – Friday", value: "7:00 AM – 10:00 PM" },
      { label: "Saturday – Sunday", value: "7:00 AM – 10:00 PM" },
    ],
  };

  return (
    <footer className="bg-gradient-dark text-sidebar-foreground relative overflow-hidden">
      {/* Subtle grid texture */}
      <div
        className="absolute inset-0 opacity-[0.025]"
        style={{
          backgroundImage:
            "linear-gradient(hsl(220 14% 90%) 1px,transparent 1px),linear-gradient(90deg,hsl(220 14% 90%) 1px,transparent 1px)",
          backgroundSize: "48px 48px",
        }}
        aria-hidden="true"
      />

      {/* Glow accent */}
      <div
        className="absolute top-0 left-1/4 w-[400px] h-[200px] -translate-y-1/2 opacity-10 rounded-full blur-3xl"
        style={{ background: "hsl(var(--primary))" }}
        aria-hidden="true"
      />

      <div className="relative container-page">
        {/* ── Main footer grid ── */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10 py-14 lg:py-16">
          {/* Brand column */}
          <div className="sm:col-span-2 lg:col-span-1">
            <Link to="/" className="inline-flex items-center gap-2.5 mb-4 group">
              <div className="w-9 h-9 rounded-xl bg-gradient-primary flex items-center justify-center text-white font-bold text-sm shadow-cta transition-transform group-hover:scale-105">
                SZ
              </div>
              <span className="text-base font-bold text-white tracking-[0.06em] uppercase">
                SportZone
              </span>
            </Link>
            <p className="text-sm leading-relaxed text-sidebar-foreground/70 max-w-[22ch]">
              Nepal's modern sports facility — basketball, pickleball &
              taekwondo.
            </p>
            <div className="mt-5 flex gap-2.5">
              {[
                { label: "FB", href: "#" },
                { label: "IG", href: "#" },
                { label: "TK", href: "#" },
              ].map(({ label, href }) => (
                <a
                  key={label}
                  href={href}
                  aria-label={label}
                  className="w-8 h-8 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center text-[11px] font-bold text-white/60 hover:bg-white/10 hover:text-white transition-colors"
                >
                  {label}
                </a>
              ))}
            </div>
          </div>

          {/* Navigation */}
          <div>
            <p className="label-eyebrow mb-4 text-white/40">Navigation</p>
            <nav className="space-y-2.5">
              {footerLinks.navigate.map(({ to, label }) => (
                <Link
                  key={to}
                  to={to}
                  className="block text-sm text-sidebar-foreground/70 hover:text-white transition-colors link-underline"
                >
                  {label}
                </Link>
              ))}
            </nav>
          </div>

          {/* Contact */}
          <div>
            <p className="label-eyebrow mb-4 text-white/40">Contact</p>
            <address className="not-italic space-y-2.5">
              {footerLinks.contact.map(({ label, href }) =>
                href ? (
                  <a
                    key={label}
                    href={href}
                    className="block text-sm text-sidebar-foreground/70 hover:text-white transition-colors"
                  >
                    {label}
                  </a>
                ) : (
                  <p key={label} className="text-sm text-sidebar-foreground/70">
                    {label}
                  </p>
                ),
              )}
            </address>
          </div>

          {/* Hours */}
          <div>
            <p className="label-eyebrow mb-4 text-white/40">Hours</p>
            <div className="space-y-3">
              {footerLinks.hours.map(({ label, value }) => (
                <div key={label}>
                  <p className="text-[11px] text-white/40 uppercase tracking-widest font-semibold">
                    {label}
                  </p>
                  <p className="text-sm text-sidebar-foreground/80 font-medium mt-0.5">
                    {value}
                  </p>
                </div>
              ))}
              <div className="inline-flex items-center gap-1.5 mt-1">
                <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse-dot" />
                <span className="text-[11px] text-green-400 font-semibold uppercase tracking-wide">
                  Open now
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* ── Bottom bar ── */}
        <div className="border-t border-white/8 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-sidebar-foreground/40">
          <span>© {currentYear} SportZone Nepal. All rights reserved.</span>
          <div className="flex gap-5">
            <Link to="/privacy" className="hover:text-white transition-colors">Privacy</Link>
            <Link to="/terms" className="hover:text-white transition-colors">Terms</Link>
          </div>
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
      <main
        className="flex-1"
        style={{ paddingTop: "calc(68px + env(safe-area-inset-top))" }}
      >
        <div className="animate-fade-in">{children}</div>
      </main>
      <Footer />
    </div>
  );
}