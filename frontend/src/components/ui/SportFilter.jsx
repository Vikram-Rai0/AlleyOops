// components/ui/SportFilter.jsx
import { useState, useRef, useEffect } from "react";
import { ChevronDown } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { CRIMSON, GREEN } from "../../constants/brand";

const SPORT_OPTIONS = [
  { value: "all",        label: "All Sports",  emoji: null  },
  { value: "basketball", label: "Basketball",  emoji: "🏀"  },
  { value: "pickleball", label: "Pickleball",  emoji: "🏓"  },
];

const SPORT_ACCENT = { basketball: CRIMSON, pickleball: GREEN };

export function SportFilter({ value, onChange }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return;
    const handler = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [open]);

  const selected  = SPORT_OPTIONS.find((o) => o.value === value) ?? SPORT_OPTIONS[0];
  const isActive  = value !== "all";
  const accent    = SPORT_ACCENT[value] ?? CRIMSON;

  return (
    <div ref={ref} className="relative flex-shrink-0">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label="Filter bookings by sport"
        className={[
          "inline-flex h-9 items-center gap-1.5 rounded-lg border px-3",
          "text-sm font-medium whitespace-nowrap",
          "transition-[border-color,background-color,box-shadow] duration-150",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
          isActive
            ? "border-ring bg-card text-foreground"
            : open
              ? "border-border bg-muted text-foreground"
              : "border-input bg-card text-foreground hover:border-border hover:bg-muted",
        ].join(" ")}
      >
        <span
          className="flex-none text-[13px] leading-none"
          aria-hidden="true"
          style={{ color: isActive ? accent : undefined }}
        >
          {selected.emoji ?? "🏅"}
        </span>
        <span>{selected.label}</span>
        <motion.span
          animate={{ rotate: open ? 180 : 0 }}
          transition={{ duration: 0.15 }}
          className="inline-flex"
        >
          <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
        </motion.span>
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            role="listbox"
            aria-label="Sport filter"
            initial={{ opacity: 0, scale: 0.95, y: -4 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: -4 }}
            transition={{ duration: 0.1 }}
            className="absolute left-0 z-50 mt-1.5 min-w-[180px] overflow-hidden
                       rounded-lg border border-border bg-card shadow-elevated"
          >
            {SPORT_OPTIONS.map((opt) => {
              const isSelected = value === opt.value;
              const dotColor   = SPORT_ACCENT[opt.value] ?? CRIMSON;
              return (
                <button
                  key={opt.value}
                  role="option"
                  type="button"
                  aria-selected={isSelected}
                  onClick={() => { onChange(opt.value); setOpen(false); }}
                  className={[
                    "flex w-full items-center gap-2.5 px-3.5 py-2.5 text-left text-sm",
                    "transition-colors focus-visible:outline-none focus-visible:bg-muted",
                    isSelected
                      ? "bg-muted font-semibold text-foreground"
                      : "font-medium text-foreground hover:bg-muted",
                  ].join(" ")}
                >
                  <span
                    className="h-1.5 w-1.5 flex-none rounded-full transition-opacity duration-100"
                    style={{ background: dotColor, opacity: isSelected ? 1 : 0 }}
                  />
                  <span className="flex-1">
                    {opt.emoji && (
                      <span aria-hidden="true" className="mr-1.5">{opt.emoji}</span>
                    )}
                    {opt.label}
                  </span>
                </button>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}