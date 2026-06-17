// src/components/gallery/GalleryLightbox.jsx
import { useEffect, useCallback, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, ChevronLeft, ChevronRight } from "lucide-react";
import VideoPlayer from "./VideoPlayer";
import { transformCldUrl } from "@/utils/cloudinary";

const slideVariants = {
  enter: (dir) => ({ opacity: 0, x: dir > 0 ? 60 : -60 }),
  center: { opacity: 1, x: 0 },
  exit: (dir) => ({ opacity: 0, x: dir > 0 ? -60 : 60 }),
};

export default function GalleryLightbox({ items, index, onClose, onPrev, onNext }) {
  const item = items?.[index] ?? null;
  const prevRef = useRef(index);
  const [direction, setDirection] = useState(0);
  const total = items?.length ?? 0;

  useEffect(() => {
    if (prevRef.current !== null && index !== null && index !== prevRef.current) {
      const isNext =
        index === prevRef.current + 1 ||
        (prevRef.current === total - 1 && index === 0);
      setDirection(isNext ? 1 : -1);
    }
    prevRef.current = index;
  }, [index, total]);

  const handleKey = useCallback(
    (e) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowLeft") onPrev();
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

  const rawBg = item
    ? item.media_type === "video"
      ? item.thumbnail_url
      : item.media_url
    : null;

  const bgSrc = rawBg ? transformCldUrl(rawBg, { w: 400, q: 20, f: "auto" }) : null;
  const fullSrc = item?.media_url
    ? transformCldUrl(item.media_url, { w: 1400, fit: "limit" })
    : null;

  return (
    <AnimatePresence>
      {item && (
        <motion.div
          key="lb-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-[200] flex items-center justify-center"
          style={{ background: "rgba(5,5,12,0.96)" }}
          onClick={onClose}
          role="dialog"
          aria-modal="true"
          aria-label="Media viewer"
        >
          {/* Blurred bg */}
          {bgSrc && (
            <div
              aria-hidden="true"
              className="absolute inset-0 scale-110 opacity-10"
              style={{
                backgroundImage: `url(${bgSrc})`,
                backgroundSize: "cover",
                backgroundPosition: "center",
                filter: "blur(32px)",
              }}
            />
          )}

          {/* Close */}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="absolute top-4 right-4 z-20 w-10 h-10 rounded-full
                       bg-white/10 hover:bg-white/20 border border-white/10
                       flex items-center justify-center text-white
                       transition-colors duration-150
                       focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
          >
            <X size={18} />
          </button>

          {/* Counter */}
          <div className="absolute top-4 left-1/2 -translate-x-1/2 z-20
                          text-[11px] font-bold tracking-widest text-white/40 uppercase">
            {index + 1} / {total}
          </div>

          {/* Prev */}
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); onPrev(); }}
            aria-label="Previous"
            className="absolute left-3 sm:left-5 z-20 w-10 h-10 rounded-full
                       bg-white/10 hover:bg-white/20 border border-white/10
                       flex items-center justify-center text-white
                       transition-colors duration-150
                       focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
          >
            <ChevronLeft size={20} />
          </button>

          {/* Next */}
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); onNext(); }}
            aria-label="Next"
            className="absolute right-3 sm:right-5 z-20 w-10 h-10 rounded-full
                       bg-white/10 hover:bg-white/20 border border-white/10
                       flex items-center justify-center text-white
                       transition-colors duration-150
                       focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
          >
            <ChevronRight size={20} />
          </button>

          {/* Media */}
          <div
            className="relative z-10 w-full max-w-5xl px-16 flex items-center justify-center"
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
                transition={{ duration: 0.25, ease: "easeOut" }}
                className="flex items-center justify-center w-full"
              >
                {item.media_type === "video" ? (
                  <VideoPlayer src={item.media_url} autoPlay />
                ) : (
                  <img
                    src={fullSrc}
                    alt=""
                    draggable={false}
                    className="max-h-[85vh] max-w-full rounded-xl object-contain shadow-2xl"
                  />
                )}
              </motion.div>
            </AnimatePresence>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}