// src/components/gallery/GalleryTabs.jsx
import { motion } from "framer-motion";
import { useRef, useEffect, useCallback, useState } from "react";

const TABS = [
  { value: "basketball",      label: "Basketball", emoji: "🏀" },
  { value: "pickleball",      label: "Pickleball", emoji: "🏓" },
  { value: "taekwondo",       label: "Taekwondo",  emoji: "🥋" },
  { value: "upcoming-events", label: "Events",     emoji: "📅" },
];

export default function GalleryTabs({ active, onChange }) {
  const listRef = useRef(null);
  const btnRefs = useRef({});
  const [overflows, setOverflows] = useState({ left: false, right: false });

  // Scroll active tab into view whenever it changes
  useEffect(() => {
    btnRefs.current[active]?.scrollIntoView?.({
      block: "nearest",
      inline: "center",
      behavior: "smooth",
    });
  }, [active]);

  // Track container width + scroll position for edge fades
  const updateFades = useCallback(() => {
    const el = listRef.current;
    if (!el) return;
    setOverflows({
      left:  el.scrollLeft > 4,
      right: el.scrollLeft < el.scrollWidth - el.clientWidth - 4,
    });
  }, []);

  useEffect(() => {
    const el = listRef.current;
    if (!el) return;
    updateFades();
    el.addEventListener("scroll", updateFades, { passive: true });
    const ro = new ResizeObserver(updateFades);
    ro.observe(el);
    return () => {
      el.removeEventListener("scroll", updateFades);
      ro.disconnect();
    };
  }, [updateFades]);

  // Roving tabindex keyboard navigation
  const handleKeyDown = useCallback(
    (e) => {
      const i = TABS.findIndex((t) => t.value === active);
      const targets = {
        ArrowRight: TABS[i + 1],
        ArrowLeft:  TABS[i - 1],
        Home:       TABS[0],
        End:        TABS[TABS.length - 1],
      };
      const next = targets[e.key];
      if (next) {
        e.preventDefault();
        onChange(next.value);
        btnRefs.current[next.value]?.focus();
      }
    },
    [active, onChange],
  );

  return (
    <div className="relative">
      {/* Left overflow fade */}
      <div
        aria-hidden="true"
        className={[
          "pointer-events-none absolute inset-y-0 left-0 z-10 w-10 rounded-l-xl",
          "bg-gradient-to-r from-background to-transparent transition-opacity duration-200",
          overflows.left ? "opacity-100" : "opacity-0",
        ].join(" ")}
      />
      {/* Right overflow fade */}
      <div
        aria-hidden="true"
        className={[
          "pointer-events-none absolute inset-y-0 right-0 z-10 w-10 rounded-r-xl",
          "bg-gradient-to-l from-background to-transparent transition-opacity duration-200",
          overflows.right ? "opacity-100" : "opacity-0",
        ].join(" ")}
      />

      <div
        ref={listRef}
        role="tablist"
        aria-label="Gallery categories"
        onKeyDown={handleKeyDown}
        className="flex gap-1 overflow-x-auto rounded-xl border border-border bg-card p-1.5 shadow-card scrollbar-none"
      >
        {TABS.map((tab) => {
          const isActive = active === tab.value;
          return (
            <button
              key={tab.value}
              ref={(el) => (btnRefs.current[tab.value] = el)}
              type="button"
              role="tab"
              aria-selected={isActive}
              tabIndex={isActive ? 0 : -1}
              onClick={() => onChange(tab.value)}
              className={[
                "relative inline-flex flex-shrink-0 items-center gap-2 rounded-lg px-4 py-2.5",
                "text-sm font-semibold tracking-wide whitespace-nowrap select-none",
                "transition-colors duration-150",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-crimson",
                "focus-visible:ring-offset-1 focus-visible:ring-offset-card",
                isActive
                  ? "text-white"
                  : "text-muted-foreground hover:bg-muted/60 hover:text-foreground",
              ].join(" ")}
            >
              {/* Sliding active pill */}
              {isActive && (
                <motion.span
                  layoutId="gallery-tab-pill"
                  className="absolute inset-0 rounded-lg bg-crimson"
                  style={{
                    zIndex: 0,
                    boxShadow: "0 2px 20px -4px rgba(185,28,28,0.6)",
                  }}
                  transition={{ type: "spring", stiffness: 380, damping: 30 }}
                />
              )}

              {/* Emoji springs up when tab activates */}
              <motion.span
                className="relative z-10 leading-none"
                animate={{ scale: isActive ? 1.2 : 1 }}
                transition={{ type: "spring", stiffness: 400, damping: 22 }}
              >
                {tab.emoji}
              </motion.span>

              <span className="relative z-10">{tab.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}