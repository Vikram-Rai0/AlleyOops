// src/layouts/PublicLayout.jsx
//
// Drop-in layout wrapper for all public pages.
// Replaces the pattern of inline <Navbar /> + <Footer /> in every page.
//
// Usage:
//   import PublicLayout from "../layouts/PublicLayout";
//
//   export default function MyPage() {
//     return (
//       <PublicLayout>
//         {/* your page sections */}
//       </PublicLayout>
//     );
//   }
//
// Optional props:
//   darkHero    {boolean}  — Pass true when your first section has a dark/image
//                           background (basketball, pickleball, taekwondo hero).
//                           The navbar is always dark-glass; this prop has no
//                           visual effect on the nav but documents intent and is
//                           reserved for future transparent-nav variants.
//
//   bgColor     {string}   — Override the page background. Defaults to "#ffffff".
//                           Use "#F9F8F5" for off-white pages (BookPage style).
//
//   className   {string}   — Extra classes on the root div.
//
// Accessibility contract:
//   • <main id="main-content"> wraps children — skip-link target.
//   • Skip link is rendered before the navbar, visible on focus.
//   • NavBar and Footer handle their own landmark roles.

import Navbar from "../components/public/Navbar";
import Footer from "../components/public/Footer";

// ── NAVBAR_HEIGHT ─────────────────────────────────────────────
// Navbar is fixed and 70px tall (set in Navbar.jsx h-[70px]).
// Pages whose first section needs to clear the navbar (non-hero pages)
// use the `padTop` prop to add pt-[70px] to the main element.
// Hero pages (dark full-bleed section) use pt-[70px] on the section itself
// so the image bleeds behind the transparent navbar — same as existing pages.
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
      {/* Invisible until focused via keyboard — WCAG 2.4.1  */}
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
          className={[
            "flex-1",
            // Non-hero pages need top padding to clear the fixed navbar.
            // Hero pages handle their own padding inside the first section.
            padTop ? `pt-[${NAVBAR_HEIGHT}px]` : "",
          ]
            .filter(Boolean)
            .join(" ")}
          style={padTop ? { paddingTop: NAVBAR_HEIGHT } : undefined}
        >
          {children}
        </main>

        <Footer />
      </div>
    </>
  );
}

// ── Convenience sub-components ────────────────────────────────
// These let pages compose standard section layouts without
// re-specifying the same max-width / padding every time.

/**
 * Full-bleed section wrapper.
 * Use for sections that have their own background color.
 *
 * <PublicSection bg="#F9F8F5" id="programs" aria-labelledby="programs-heading">
 *   <div>…</div>
 * </PublicSection>
 */
export function PublicSection({
  children,
  bg,
  id,
  className = "",
  ...rest
}) {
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

/**
 * Constrained content container — matches the `.container-page` utility
 * used throughout existing pages (max-w-7xl, responsive horizontal padding).
 *
 * <PageContainer>
 *   <h2>…</h2>
 * </PageContainer>
 */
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