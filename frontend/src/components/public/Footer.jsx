// src/components/public/Footer.jsx
import { Link } from "react-router-dom";
import { FaFacebookF, FaInstagram, FaWhatsapp } from "react-icons/fa";
import { MdOutlineMail, MdOutlineLocationOn, MdOutlineSchedule } from "react-icons/md";
import { ArrowRight } from "lucide-react";

const footerNav = [
  { label: "Home", href: "/#home" },
  { label: "Book a Court", href: "/book" },
  { label: "Availability", href: "/#availability" },
  { label: "Gallery", href: "/gallery" },
];

function ColHead({ children }) {
  return (
    <p className="mb-4 text-[10px] font-bold uppercase leading-none tracking-[0.22em] text-white/60">
      {children}
    </p>
  );
}

export default function Footer() {
  return (
    <footer className="bg-[#101116] text-white/65">
      {/* ── Court-line accent ──────────────────────────────────── */}
      <div className="h-px bg-gradient-to-r from-transparent via-crimson/50 to-transparent" />

      {/* ── Main grid ──────────────────────────────────────────── */}
     <div
  className="mx-auto max-w-7xl px-5 pt-12 sm:px-6 lg:px-10 lg:pt-16"
  style={{
    paddingBottom: "max(2rem, env(safe-area-inset-bottom))",
    paddingLeft: "max(1rem, env(safe-area-inset-left))",
    paddingRight: "max(1rem, env(safe-area-inset-right))",
  }}
>
        <div className="mb-12 grid grid-cols-1 gap-x-10 gap-y-10 border-b border-white/[0.07] pb-12 sm:grid-cols-2 lg:grid-cols-[1.45fr_0.75fr_1fr_1.15fr]">

          {/* Brand */}
          <div className="sm:col-span-2 lg:col-span-1">
            <div className="mb-4 flex items-center gap-3">
              <span className="h-8 w-1 rounded-full bg-crimson" />
              <span className="font-display text-2xl leading-none tracking-[0.08em] text-white">
                ALLEY OOPS
              </span>
            </div>
            <p className="max-w-[280px] text-sm leading-6 text-white/55">
              Your neighborhood sports facility in Lazimpat, Kathmandu.
              Play, train, and book with ease.
            </p>
            <div className="mt-5 flex gap-2.5">
              <a
                href="https://www.facebook.com/AlleyOopsNepal"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Facebook"
                className="flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-sm text-white/65 transition-colors duration-150 hover:border-white/25 hover:bg-white/[0.08] hover:text-white"
              >
                <FaFacebookF />
              </a>
              <a
                href="https://www.instagram.com/alleyoopsnepal"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Instagram"
                className="flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-sm text-white/65 transition-colors duration-150 hover:border-white/25 hover:bg-white/[0.08] hover:text-white"
              >
                <FaInstagram />
              </a>
            </div>
          </div>

          {/* Navigation */}
          <div>
            <ColHead>Explore</ColHead>
            <ul className="space-y-2.5">
              {footerNav.map(({ label, href }) => (
                <li key={label}>
                  <Link
                    to={href}
                    className="group inline-flex min-h-8 items-center gap-2 text-sm text-white/55 transition-colors duration-150 hover:text-white"
                  >
                    {label}
                    <ArrowRight size={12} className="translate-x-[-4px] opacity-0 transition-all duration-150 group-hover:translate-x-0 group-hover:opacity-100" aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Visit */}
          <div>
            <ColHead>Visit</ColHead>
            <a
              href="https://maps.google.com/?q=Lazimpat+Kathmandu+Nepal"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-start gap-2.5 text-sm leading-6 text-white/55 transition-colors hover:text-white"
            >
              <MdOutlineLocationOn className="mt-1 shrink-0 text-base text-crimson" aria-hidden="true" />
              <address className="not-italic">
                Lazimpat Marg
                <br />
                Kathmandu 44600
                <br />
                Nepal
              </address>
            </a>
            <div className="mt-4 flex items-start gap-2.5 text-sm leading-6 text-white/55">
              <MdOutlineSchedule className="mt-1 shrink-0 text-base text-crimson" aria-hidden="true" />
              <p>
                Open daily
                <br />
                7:00 AM – 10:00 PM
              </p>
            </div>
          </div>

          {/* Contact + Payment */}
          <div>
            <ColHead>Contact</ColHead>
            <div className="space-y-2.5 mb-7">
              <a
                href="tel:9769361113"
                className="flex min-h-10 items-center gap-2.5 text-sm text-white/55 transition-colors duration-150 hover:text-white"
              >
                <FaWhatsapp className="shrink-0 text-base text-[#25D366]" />
                9769361113
              </a>
              <a
                href="mailto:allyoops369@gmail.com"
                className="flex min-h-10 items-center gap-2.5 break-all text-sm text-white/55 transition-colors duration-150 hover:text-white"
              >
                <MdOutlineMail className="shrink-0 text-base text-crimson" />
                allyoops369@gmail.com
              </a>
            </div>

            <ColHead>Payment</ColHead>
            <div className="flex flex-wrap gap-2">
              <span className="rounded-md border border-white/[0.08] bg-white/[0.03] px-3 py-2 text-xs text-white/55">
                eSewa
              </span>
              <span className="rounded-md border border-white/[0.08] bg-white/[0.03] px-3 py-2 text-xs text-white/55">
                Cash
              </span>
            </div>
          </div>
        </div>

        {/* ── Bottom bar ───────────────────────────────────────── */}
        <div className="flex flex-col items-center justify-between gap-2 py-5 xs:flex-row">
          <p className="text-center text-[11px] tracking-wide text-white/40 xs:text-left">
            © {new Date().getFullYear()} AlleyOops Nepal. All rights reserved.
          </p>
          <Link
            to="/admin/login"
            className="min-h-11 inline-flex items-center text-[11px] text-white/25 transition-colors duration-150 hover:text-white/55"
          >
            Admin →
          </Link>
        </div>
      </div>
    </footer>
  );
}