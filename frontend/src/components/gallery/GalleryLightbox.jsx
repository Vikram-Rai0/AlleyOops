import { useEffect, useCallback, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, ChevronLeft, ChevronRight } from "lucide-react";
import VideoPlayer from "./VideoPlayer";
import { transformCldUrl } from "@/utils/cloudinary"; // ← add

// slideVariants and NavButton unchanged …

export default function GalleryLightbox({ items, index, onClose, onPrev, onNext }) {
  const item = items?.[index] ?? null;

  const prevIndexRef = useRef(index);
  const [direction, setDirection] = useState(0);

  useEffect(() => {
    if (prevIndexRef.current !== null && index !== null && index !== prevIndexRef.current) {
      const total = items?.length ?? 1;
      const isNext = index === prevIndexRef.current + 1 || (prevIndexRef.current === total - 1 && index === 0);
      setDirection(isNext ? 1 : -1);
    }
    prevIndexRef.current = index;
  }, [index, items?.length]);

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

  // ── Blurred cinematic background — tiny is fine, CSS blurs it anyway ──
  const rawBg  = item ? (item.media_type === "video" ? item.thumbnail_url : item.media_url) : null;
  const bgSrc  = rawBg ? transformCldUrl(rawBg, { w: 400, q: 30, f: 'auto' }) : null;

  // ── Full-size lightbox image — wide enough for retina max-w-5xl ────────
  const fullSrc = item?.media_url
    ? transformCldUrl(item.media_url, { w: 1400, fit: 'limit' })  // 'limit' = never upscale
    : null;

  return (
    <AnimatePresence>
      {item && (
        <motion.div
          key="lightbox-backdrop"
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-[100] flex items-center justify-center p-4"
          style={{ background: "rgba(0,0,0,0.92)" }}
          onClick={onClose}
          role="dialog" aria-modal="true" aria-label="Media viewer"
        >
          {bgSrc && (
            <div
              aria-hidden="true"
              className="absolute inset-0 scale-110 opacity-20"
              style={{ backgroundImage: `url(${bgSrc})`, backgroundSize: "cover", backgroundPosition: "center", filter: "blur(24px)" }}
            />
          )}

          <div className="relative z-10 flex w-full max-w-5xl items-center justify-center" onClick={(e) => e.stopPropagation()}>
            <AnimatePresence mode="wait" custom={direction}>
              <motion.div key={index} custom={direction} variants={slideVariants} initial="enter" animate="center" exit="exit" className="flex items-center justify-center">
                {item.media_type === "video" ? (
                  <VideoPlayer src={item.media_url} autoPlay />
                ) : (
                  <img
                    src={fullSrc}             // ← transformed full-size
                    alt=""
                    className="max-h-[85vh] max-w-full rounded-xl object-contain shadow-2xl"
                    draggable={false}
                  />
                )}
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Close / Prev / Next / counter — unchanged */}
          {/* … */}
        </motion.div>
      )}
    </AnimatePresence>
  );
}