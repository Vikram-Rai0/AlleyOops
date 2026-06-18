// src/layouts/PublicLayout.jsx
import Navbar from "../components/public/Navbar";
import Footer from "../components/public/Footer";

// NAVBAR_HEIGHT is the *content* height of the nav bar (no safe area).
// The actual offset that clears the navbar = CSS var(--navbar-h), which
// equals 70px + env(safe-area-inset-top) on iOS standalone PWA.
export const NAVBAR_HEIGHT = 70; // px — keep in sync with Navbar.jsx h-[70px]

export default function PublicLayout({
  children,
  bgColor = "#ffffff",
  darkHero = false,
  padTop = false,
  className = "",
}) {
  return (
    <>
      {/* ── Skip-to-content link ─────────────────────────── */}
      <a
        href="#main-content"
        className={[
          "fixed left-4 z-[200] -translate-y-full rounded-lg px-4 py-2.5",
          "bg-crimson text-sm font-semibold text-white shadow-lg",
          "transition-transform duration-150",
          "focus:translate-y-4 focus:outline-none focus:ring-2 focus:ring-white",
        ].join(" ")}
        style={{ top: 0 }}
      >
        Skip to content
      </a>

      {/* ── Root shell ───────────────────────────────────── */}
      <div
        className={["flex min-h-screen flex-col", className].join(" ")}
        style={{ backgroundColor: bgColor, color: "#191825" }}
      >
        {/* Navbar is fixed — sits outside document flow */}
        <Navbar />

        {/* ── Page content ─────────────────────────────── */}
        <main
          id="main-content"
          aria-label="Page content"
          className="flex-1"
          // Use CSS var(--navbar-h) instead of a hardcoded px value.
          // var(--navbar-h) = 70px on desktop/Android
          //                 = 70px + env(safe-area-inset-top) on iOS standalone PWA
          // Hero pages (padTop=false) still apply this on their own first section.
          style={padTop ? { paddingTop: "var(--navbar-h)" } : undefined}
        >
          {children}
        </main>

        <Footer />
      </div>
    </>
  );
}

export function PublicSection({ children, bg, id, className = "", ...rest }) {
  return (
    <section
      id={id}
      className={["py-20 md:py-24", className].join(" ")}
      style={bg ? { backgroundColor: bg } : undefined}
      {...rest}
    >
      {children}
    </section>
  );
}

export function PageContainer({ children, className = "" }) {
  return (
    <div
      className={[
        "mx-auto max-w-7xl px-4 sm:px-6 lg:px-10",
        className,
      ].join(" ")}
    >
      {children}
    </div>
  );
}