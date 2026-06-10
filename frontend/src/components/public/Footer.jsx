// src/components/public/Footer.jsx
import { Link } from "react-router-dom";
// import { SZLogo } from "./Navbar"; // Reuse the logo component from Navbar.jsx
import { FaFacebookF, FaInstagram, FaWhatsapp, } from "react-icons/fa";
import { MdOutlineMail } from "react-icons/md";

const footerNav = [
  { label: "Home", href: "/#home" },
  { label: "Book a Court", href: "/book" },
  { label: "Availability", href: "/#availability" },
  { label: "Sports", href: "/#sports" },
  { label: "Location", href: "/#location" },
];

/* ── Reusable column header ──────────────────────────────────── */
function ColHead({ children }) {
  return (
    <p className="text-[11px] font-bold tracking-[0.2em] uppercase text-crimson mb-4 leading-none">
      {children}
    </p>
  );
}

export default function Footer() {
  return (
    <footer className="bg-[#0f1117] text-white/45">
      {/* ── Main grid ──────────────────────────────────────────── */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 pt-14 sm:pt-16 pb-8">
        <div className="grid grid-cols-1 xs:grid-cols-2 md:grid-cols-4 gap-x-8 gap-y-10 mb-12">
          {/* Brand */}
          <div className="xs:col-span-2 md:col-span-1">
            <div className="mb-5">
              {/* <SZLogo className="h-10 w-10 rounded-full mb-2" /> */}
            </div>
            <p className="text-sm leading-relaxed text-gray-400 max-w-[240px]">
              Kathmandu's premium sports facility. Professional court,
              world-class surfaces, instant booking.
            </p>

            <div className="flex gap-4 text-xl mt-4">
              <a
                href="https://www.facebook.com/AlleyOopsNepal"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-blue-500 transition duration-300"
              >
                <FaFacebookF />
              </a>

              <a
                href="https://www.instagram.com/alleyoopsnepal?utm_source=ig_web_button_share_sheet&igsh=ZDNlZDc0MzIxNw=="
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-pink-700 transition duration-300"
              >
                <FaInstagram />
              </a>
            </div>
          </div>

          {/* Navigation */}
          <div>
            <ColHead>Navigation</ColHead>
            <ul className="space-y-2.5">
              {footerNav.map(({ label, href }) => (
                <li key={label}>
                  <Link
                    to={href}
                    className="text-sm text-gray-400 hover:text-white transition-colors duration-150"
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
            <address className="not-italic text-sm leading-relaxed text-gray-400">
              Lazimpat Marg
              <br />
              Kathmandu 44600
              <br />
              Nepal
            </address>
            <p className="text-sm text-gray-400 mt-4 leading-relaxed">
              Open daily
              <br />
              7:00 AM – 10:00 PM
            </p>
          </div>

          {/* Contact + Payment */}
          <div>
            <ColHead>Contact</ColHead>
            <div className="space-y-2.5 mb-6">
              <a
                href="tel:9769361113"
                className="block text-sm text-gray-400 hover:text-white transition-colors duration-150"
              >
                <FaWhatsapp className="inline mr-2 text-xl hover:text-green-500" /> 9769361113
              </a>
              <a
                href="mailto:allyoops369@gmail.com"
                className="block text-sm text-gray-400 hover:text-white transition-colors duration-150 break-all"
              >
                <MdOutlineMail className="inline mr-2 text-xl hover:text-blue-500" /> allyoops369@gmail.com
              </a>
            </div>

            <ColHead>Payment</ColHead>
            <div className="inline-flex items-center gap-2 bg-white/[0.05] border border-white/[0.08] rounded-lg px-3 py-2">
              <span className="text-base leading-none" aria-hidden="true">
                🧾
              </span>
              <span className="text-xs font-semibold text-gray-400 leading-none">
                Cash on arrival
              </span>
            </div>
          </div>
        </div>

        {/* ── Bottom bar ───────────────────────────────────────── */}
        <div className="border-t border-white/[0.06] pt-6 flex flex-col xs:flex-row items-center justify-between gap-3">
          <p className="text-xs text-gray-500 text-center xs:text-left">
            © {new Date().getFullYear()} SportZone Nepal. All rights reserved.
          </p>
          <Link
            to="/admin/login"
            className="text-xs text-white/20 hover:text-white/50 transition-colors duration-150"
          >
            Admin →
          </Link>
        </div>
      </div>
    </footer>
  );
}
