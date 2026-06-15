// src/components/gallery/GalleryLightbox.jsx
import { useEffect, useCallback, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, ChevronLeft, ChevronRight } from "lucide-react";
import VideoPlayer from "./VideoPlayer";

/*
 * Directional slide variants.
 * `custom` is the direction value (1 = forward, -1 = backward).
 * Items enter from the direction of travel and exit the opposite way.
 */
const slideVariants = {
  enter:  (dir) => ({ x: dir * 52, opacity: 0, scale: 0.97 }),
  center: {
    x: 0,
    opacity: 1,
    scale:   1,
    transition: { duration: 0.22, ease: [0.22, 1, 0.36, 1] },
  },
  exit:   (dir) => ({
    x: -dir * 52,
    opacity: 0,
    scale:   0.97,
    transition: { duration: 0.16, ease: "easeIn" },
  }),
};

/* Reusable glassmorphic nav button */
function NavButton({ onClick, label, children, className = "" }) {
  return (
    <button
      onClick={onClick}
      aria-label={label}
      className={[
        "grid h-11 w-11 place-items-center rounded-full",
        "border border-white/15 bg-white/10 backdrop-blur-md text-white",
        "transition-all duration-150 hover:bg-white/20 hover:scale-105",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white",
        className,
      ].join(" ")}
    >
      {children}
    </button>
  );
}

export default function GalleryLightbox({ items, index, onClose, onPrev, onNext }) {
  const item = items?.[index] ?? null;

  /* Track slide direction for animated transition */
  const prevIndexRef = useRef(index);
  const [direction, setDirection] = useState(0);

  useEffect(() => {
    if (
      prevIndexRef.current !== null &&
      index !== null &&
      index !== prevIndexRef.current
    ) {
      const total  = items?.length ?? 1;
      const prev   = prevIndexRef.current;
      const curr   = index;
      const isNext =
        curr === prev + 1 || (prev === total - 1 && curr === 0);
      setDirection(isNext ? 1 : -1);
    }
    prevIndexRef.current = index;
  }, [index, items?.length]);

  /* Keyboard: Escape → close, Arrow keys → navigate */
  const handleKey = useCallback(
    (e) => {
      if (e.key === "Escape")     onClose();
      if (e.key === "ArrowLeft")  onPrev();
      if (e.key === "ArrowRight") onNext();
    },
    [onClose, onPrev, onNext],
  );

  useEffect(() => {
    if (!item) return;
    document.addEventListener("keydown", handleKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", handleKey);
      document.body.style.overflow = "";
    };
  }, [item, handleKey]);

  /* Thumbnail for blurred cinematic background */
  const bgSrc = item
    ? item.media_type === "video"
      ? item.thumbnail_url
      : item.media_url
    : null;

  return (
    <AnimatePresence>
      {item && (
        <motion.div
          key="lightbox-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-[100] flex items-center justify-center p-4"
          style={{ background: "rgba(0,0,0,0.92)" }}
          onClick={onClose}
          role="dialog"
          aria-modal="true"
          aria-label="Media viewer"
        >
          {/*
            ── Cinematic blurred background ──────────────────────
            The current media's thumbnail is stretched and blurred
            behind everything, giving depth without extra downloads.
          */}
          {bgSrc && (
            <div
              aria-hidden="true"
              className="absolute inset-0 scale-110 opacity-20"
              style={{
                backgroundImage:    `url(${bgSrc})`,
                backgroundSize:     "cover",
                backgroundPosition: "center",
                filter:             "blur(24px)",
              }}
            />
          )}

          {/* ── Media container — stop-propagation prevents backdrop close ── */}
          <div
            className="relative z-10 flex w-full max-w-5xl items-center justify-center"
            onClick={(e) => e.stopPropagation()}
          >
            <AnimatePresence mode="wait" custom={direction}>
              <motion.div
                key={index}
                custom={direction}
                variants={slideVariants}
                initial="enter"
                animate="center"
                exit="exit"
                className="flex items-center justify-center"
              >
                {item.media_type === "video" ? (
                  <VideoPlayer src={item.media_url} autoPlay />
                ) : (
                  <img
                    src={item.media_url}
                    alt=""
                    className="max-h-[85vh] max-w-full rounded-xl object-contain shadow-2xl"
                    draggable={false}
                  />
                )}
              </motion.div>
            </AnimatePresence>
          </div>

          {/* ── Close ─────────────────────────────────────────── */}
          <NavButton
            onClick={onClose}
            label="Close"
            className="absolute right-4 top-4"
          >
            <X className="h-5 w-5" />
          </NavButton>

          {/* ── Prev arrow ────────────────────────────────────── */}
          {items.length > 1 && (
            <NavButton
              onClick={(e) => { e.stopPropagation(); onPrev(); }}
              label="Previous"
              className="absolute left-3 top-1/2 -translate-y-1/2"
            >
              <ChevronLeft className="h-6 w-6" />
            </NavButton>
          )}

          {/* ── Next arrow ────────────────────────────────────── */}
          {items.length > 1 && (
            <NavButton
              onClick={(e) => { e.stopPropagation(); onNext(); }}
              label="Next"
              className="absolute right-3 top-1/2 -translate-y-1/2"
            >
              <ChevronRight className="h-6 w-6" />
            </NavButton>
          )}

          {/* ── Counter / dot indicator ───────────────────────── */}
          {items.length > 1 && (
            <div className="absolute bottom-4 left-1/2 -translate-x-1/2">
              {items.length <= 12 ? (
                /*
                  Pill-dot indicator for small galleries.
                  Active item becomes a wider pill; inactive dots are circles.
                  No numbers needed — position is visually obvious.
                */
                <div className="flex items-center gap-1.5">
                  {items.map((_, i) => (
                    <div
                      key={i}
                      className={[
                        "rounded-full transition-all duration-200",
                        i === index
                          ? "h-1.5 w-4 bg-white"
                          : "h-1.5 w-1.5 bg-white/30",
                      ].join(" ")}
                    />
                  ))}
                </div>
              ) : (
                /* Text counter for large galleries (> 12 items) */
                <span className="rounded-full border border-white/10 bg-black/50 px-3.5 py-1.5 text-xs font-medium text-white backdrop-blur-sm">
                  {index + 1} / {items.length}
                </span>
              )}
            </div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}