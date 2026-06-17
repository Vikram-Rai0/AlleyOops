// src/components/gallery/MediaGrid.jsx
import { useState, useCallback } from "react";
import { motion } from "framer-motion";
import { Play } from "lucide-react";
import GalleryLightbox from "./GalleryLightbox";

const SPORT_ACCENT = {
  basketball: "#C8341A",
  pickleball: "#1D7245",
  taekwondo:  "#C8341A",
};

/* ─── Single media card ──────────────────────────────────────── */
function MediaCard({ item, index, onClick, sport }) {
  const isVideo = item.media_type === "video";
  const src = isVideo ? item.thumbnail_url : item.media_url;
  const accent = SPORT_ACCENT[sport] || "#C8341A";

  // Every 7th card is wide (spans 2 cols) for visual rhythm
  const isWide = index % 7 === 0;

  return (
    <motion.button
      type="button"
      onClick={onClick}
      aria-label={isVideo ? "Play video" : "View photo"}
      className={[
        "group relative overflow-hidden rounded-xl bg-white/5",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40",
        isWide ? "col-span-2 aspect-[16/9]" : "col-span-1 aspect-[4/3]",
      ].join(" ")}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.04, duration: 0.35 }}
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
    >
      <img
        src={src}
        alt=""
        loading="lazy"
        decoding="async"
        className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
      />

      {/* Base overlay */}
      <div className="absolute inset-0 bg-black/20 group-hover:bg-black/10 transition-colors duration-300" />

      {/* Bottom glow on hover */}
      <div
        className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-400"
        style={{ background: `linear-gradient(to top, ${accent}40, transparent 50%)` }}
      />

      {/* Video play button */}
      {isVideo && (
        <div className="absolute inset-0 flex items-center justify-center">
          <div
            className="w-12 h-12 rounded-full flex items-center justify-center
                       bg-white/15 backdrop-blur-sm border border-white/25
                       group-hover:bg-white/25 transition-colors duration-200"
          >
            <Play className="w-5 h-5 fill-white text-white ml-0.5" />
          </div>
        </div>
      )}

      {/* Type badge */}
      <span
        className={[
          "absolute top-2.5 right-2.5 text-[9px] font-bold uppercase tracking-widest",
          "px-2 py-0.5 rounded-md border border-white/10 backdrop-blur-sm",
          isVideo ? "bg-crimson/70 text-white" : "bg-black/40 text-white/70",
        ].join(" ")}
      >
        {isVideo ? "VIDEO" : "PHOTO"}
      </span>
    </motion.button>
  );
}

/* ─── Skeleton ───────────────────────────────────────────────── */
function Skeleton({ count = 12 }) {
  return (
    <>
      <style>{`
        @keyframes gshimmer {
          0%   { transform: translateX(-100%); }
          100% { transform: translateX(200%); }
        }
        .g-shimmer { animation: gshimmer 1.6s ease-in-out infinite; }
      `}</style>
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className={[
            "relative overflow-hidden rounded-xl bg-white/5",
            i % 7 === 0 ? "col-span-2 aspect-[16/9]" : "col-span-1 aspect-[4/3]",
          ].join(" ")}
        >
          <div
            className="g-shimmer absolute inset-0"
            style={{
              background: "linear-gradient(90deg, transparent, rgba(255,255,255,0.04), transparent)",
              animationDelay: `${i * 0.07}s`,
            }}
          />
        </div>
      ))}
    </>
  );
}

/* ─── Grid ───────────────────────────────────────────────────── */
export default function MediaGrid({
  items = [],
  isLoading = false,
  skeletonCount = 12,
  sport = "basketball",
}) {
  const [lightboxIndex, setLightboxIndex] = useState(null);
  const open = useCallback((i) => setLightboxIndex(i), []);
  const close = useCallback(() => setLightboxIndex(null), []);
  const prev = useCallback(() => setLightboxIndex((i) => (i <= 0 ? items.length - 1 : i - 1)), [items.length]);
  const next = useCallback(() => setLightboxIndex((i) => (i >= items.length - 1 ? 0 : i + 1)), [items.length]);

  if (isLoading) {
    return (
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
        <Skeleton count={skeletonCount} />
      </div>
    );
  }

  if (!items.length) {
    return (
      <div className="py-24 text-center">
        <p className="text-5xl mb-4">📷</p>
        <p className="text-white/40 text-sm">No media uploaded yet for this sport.</p>
      </div>
    );
  }

  return (
    <>
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
        {items.map((item, i) => (
          <MediaCard
            key={item.id}
            item={item}
            index={i}
            sport={sport}
            onClick={() => open(i)}
          />
        ))}
      </div>

      <GalleryLightbox
        items={items}
        index={lightboxIndex}
        onClose={close}
        onPrev={prev}
        onNext={next}
      />
    </>
  );
}