// src/components/gallery/GalleryLightbox.jsx
import { useEffect, useCallback, useRef } from "react";
import { X, ChevronLeft, ChevronRight } from "lucide-react";
import VideoPlayer from "./VideoPlayer";
import { transformCldUrl } from "@/utils/cloudinary";

export default function GalleryLightbox({ items, index, onClose, onPrev, onNext }) {
  const item = items?.[index] ?? null;
  const prevRef = useRef(index);
  const total = items?.length ?? 0;

  useEffect(() => {
    prevRef.current = index;
  }, [index]);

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

  if (!item) return null;

  const rawBg = item.media_type === "video" ? item.thumbnail_url : item.media_url;
  const bgSrc = rawBg ? transformCldUrl(rawBg, { w: 400, q: 20, f: "auto" }) : null;
  const fullSrc = item.media_url
    ? transformCldUrl(item.media_url, { w: 1400, fit: "limit" })
    : null;

  return (
    <div
      className="fixed inset-0 z-[200] flex animate-fade-in items-center justify-center bg-[#0a0a0f]/96"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Media viewer"
    >
      {bgSrc && (
        <div
          aria-hidden="true"
          className="absolute inset-0 scale-110 opacity-[0.07]"
          style={{
            backgroundImage: `url(${bgSrc})`,
            backgroundSize: "cover",
            backgroundPosition: "center",
          }}
        />
      )}

      <button
        type="button"
        onClick={onClose}
        aria-label="Close"
        className="absolute right-4 top-4 z-20 flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-white/10 text-white transition-colors duration-150 hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
      >
        <X size={18} />
      </button>

      <div className="absolute left-1/2 top-4 z-20 -translate-x-1/2 text-[11px] font-bold uppercase tracking-widest text-white/40">
        {index + 1} / {total}
      </div>

      <button
        type="button"
        onClick={(e) => { e.stopPropagation(); onPrev(); }}
        aria-label="Previous"
        className="absolute left-3 z-20 flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-white/10 text-white transition-colors duration-150 hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40 sm:left-5"
      >
        <ChevronLeft size={20} />
      </button>

      <button
        type="button"
        onClick={(e) => { e.stopPropagation(); onNext(); }}
        aria-label="Next"
        className="absolute right-3 z-20 flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-white/10 text-white transition-colors duration-150 hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40 sm:right-5"
      >
        <ChevronRight size={20} />
      </button>

      <div
        className="relative z-10 flex w-full max-w-5xl items-center justify-center px-16"
        onClick={(e) => e.stopPropagation()}
      >
        <div key={index} className="flex w-full items-center justify-center">
          {item.media_type === "video" ? (
            <VideoPlayer src={item.media_url} autoPlay />
          ) : (
            <img
              src={fullSrc}
              alt=""
              draggable={false}
              className="max-h-[85vh] max-w-full rounded-lg object-contain shadow-elevated"
            />
          )}
        </div>
      </div>
    </div>
  );
}
