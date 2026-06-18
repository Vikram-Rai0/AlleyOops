// src/components/public/Footer.jsx
import { Link } from "react-router-dom";
import { FaFacebookF, FaInstagram, FaWhatsapp } from "react-icons/fa";
import { MdOutlineMail } from "react-icons/md";

const footerNav = [
  { label: "Home", href: "/#home" },
  { label: "Book a Court", href: "/book" },
  { label: "Availability", href: "/#availability" },
  { label: "Sports", href: "/#sports" },
  { label: "Location", href: "/#location" },
];

function ColHead({ children }) {
  return (
    <p className="text-[10px] font-semibold tracking-[0.18em] uppercase text-crimson mb-4 leading-none">
      {children}
    </p>
  );
}

export default function Footer() {
  return (
    <footer className="bg-[#0d0f14] text-white/50">
      {/* ── Court-line accent ──────────────────────────────────── */}
      <div className="h-px bg-gradient-to-r from-transparent via-crimson/50 to-transparent" />

      {/* ── Main grid ──────────────────────────────────────────── */}
     <div
  className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 pt-14"
  style={{
    paddingBottom: "max(2rem, env(safe-area-inset-bottom))",
    paddingLeft: "max(1rem, env(safe-area-inset-left))",
    paddingRight: "max(1rem, env(safe-area-inset-right))",
  }}
>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-8 gap-y-10 mb-12">

          {/* Brand */}
          <div className="sm:col-span-2 lg:col-span-1">
            <span className="block font-['Bebas_Neue'] text-[2rem] tracking-widest text-white leading-none mb-3">
              SportZone
            </span>
            <p className="text-sm leading-relaxed text-white/40 max-w-[220px]">
              Kathmandu's premium sports facility — professional courts,
              world-class surfaces, instant booking.
            </p>
            <div className="flex gap-2.5 mt-5">
              <a
                href="https://www.facebook.com/AlleyOopsNepal"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Facebook"
                className="w-8 h-8 rounded-full border border-white/10 flex items-center justify-center text-xs text-white/40 hover:text-white hover:border-white/30 transition-all duration-200"
              >
                <FaFacebookF />
              </a>
              <a
                href="https://www.instagram.com/alleyoopsnepal"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Instagram"
                className="w-8 h-8 rounded-full border border-white/10 flex items-center justify-center text-xs text-white/40 hover:text-white hover:border-white/30 transition-all duration-200"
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
                    className="text-sm text-white/40 hover:text-white transition-colors duration-150"
                  >
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Visit */}
          <div>
            <ColHead>Visit</ColHead>
            <address className="not-italic text-sm leading-relaxed text-white/40">
              Lazimpat Marg
              <br />
              Kathmandu 44600
              <br />
              Nepal
            </address>
            <p className="text-sm text-white/40 mt-4 leading-relaxed">
              Open daily
              <br />
              7:00 AM – 10:00 PM
            </p>
          </div>

          {/* Contact + Payment */}
          <div>
            <ColHead>Contact</ColHead>
            <div className="space-y-2.5 mb-7">
              <a
                href="tel:9769361113"
                className="flex items-center gap-2 text-sm text-white/40 hover:text-white transition-colors duration-150"
              >
                <FaWhatsapp className="text-base shrink-0" />
                9769361113
              </a>
              <a
                href="mailto:allyoops369@gmail.com"
                className="flex items-center gap-2 text-sm text-white/40 hover:text-white transition-colors duration-150"
              >
                <MdOutlineMail className="text-base shrink-0" />
                allyoops369@gmail.com
              </a>
            </div>

            <ColHead>Payment</ColHead>
            <div className="inline-flex items-center gap-2 border border-white/[0.07] rounded-md px-3 py-1.5">
              <span className="text-sm leading-none" aria-hidden="true">🧾</span>
              <span className="text-xs text-white/35 leading-none">Cash on arrival</span>
            </div>
          </div>
        </div>

        {/* ── Bottom bar ───────────────────────────────────────── */}
        <div className="border-t border-white/[0.05] pt-6 flex flex-col xs:flex-row items-center justify-between gap-2">
          <p className="text-[11px] text-white/25 tracking-wide">
            © {new Date().getFullYear()} SportZone Nepal. All rights reserved.
          </p>
          <Link
            to="/admin/login"
            className="text-[11px] text-white/15 hover:text-white/40 transition-colors duration-150"
          >
            Admin →
          </Link>
        </div>
      </div>
    </footer>
  );
}