// src/pages/Gallery.jsx
import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { galleryApi } from "../api/index";
import PublicLayout from "../layouts/PublicLayout";
import MediaGrid from "../components/gallery/MediaGrid";
import GalleryLightbox from "../components/gallery/GalleryLightbox";

/* ─── Categories ─────────────────────────────────────────────── */
const CATEGORIES = [
  {
    value: "basketball",
    label: "Basketball",
    emoji: "🏀",
    color: "#C8341A",
    ring: "#C8341A",
    img: "/basketballTrng.webp",
  },
  {
    value: "pickleball",
    label: "Pickleball",
    emoji: "🏓",
    color: "#1D7245",
    ring: "#1D7245",
    img: "/pickleballTrng.webp",
  },
  {
    value: "taekwondo",
    label: "Taekwondo",
    emoji: "🥋",
    color: "#C8341A",
    ring: "#C8341A",
    img: "/taekwondoTrng.webp",
  },
  {
    value: "upcoming-events",
    label: "Events",
    emoji: "📅",
    color: "#7c3aed",
    ring: "#7c3aed",
    img: null, // populated dynamically below from the first event's media
  },
];

const SPORT_TABS = new Set(["basketball", "pickleball", "taekwondo"]);

/* ─── Poster media — image OR video, shown directly, no click required ── */
function PosterMedia({ src, type, alt, className }) {
  if (!src) return null;
  if (type === "video") {
    return (
      <video
        src={src}
        muted
        loop
        autoPlay
        playsInline
        preload="metadata"
        className={className}
      />
    );
  }
  return <img src={src} alt={alt} loading="lazy" className={className} />;
}

/* ─── Story bubble ───────────────────────────────────────────── */
function StoryBubble({ cat, isActive, onClick }) {
  return (
    <motion.button
      type="button"
      onClick={() => onClick(cat.value)}
      className="flex flex-col items-center gap-2 focus-visible:outline-none group flex-shrink-0"
      whileTap={{ scale: 0.93 }}
      transition={{ type: "spring", stiffness: 400, damping: 25 }}
    >
      {/* Ring + avatar */}
      <div
        className="p-[3px] rounded-full transition-all duration-300"
        style={{
          background: isActive
            ? `linear-gradient(135deg, ${cat.ring}, ${cat.ring}99)`
            : "transparent",
          boxShadow: isActive ? `0 0 0 2px white, 0 0 0 4px ${cat.ring}` : "0 0 0 2px #e5e7eb",
        }}
      >
        <div className="w-16 h-16 sm:w-20 sm:h-20 lg:w-[88px] lg:h-[88px] rounded-full overflow-hidden bg-gray-100 relative">
          {cat.img ? (
            <PosterMedia
              src={cat.img}
              type={cat.imgType}
              alt={cat.label}
              className="w-full h-full object-cover"
            />
          ) : (
            <div
              className="w-full h-full flex items-center justify-center text-3xl"
              style={{ background: `${cat.color}15` }}
            >
              {cat.emoji}
            </div>
          )}
          {/* Active overlay tint */}
          {isActive && (
            <div
              className="absolute inset-0 opacity-20"
              style={{ background: cat.color }}
            />
          )}
        </div>
      </div>

      {/* Label */}
      <span
        className="text-[11px] font-semibold tracking-wide transition-colors duration-200"
        style={{ color: isActive ? cat.color : "#6b7280" }}
      >
        {cat.label}
      </span>
    </motion.button>
  );
}

/* ─── Event poster card ──────────────────────────────────────── */
function EventCard({ item, index, onClick }) {
  const dateLabel = item.event_at
    ? new Date(item.event_at).toLocaleDateString("en-NP", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : null;

  return (
    <motion.button
      type="button"
      onClick={onClick}
      className="group relative w-full overflow-hidden rounded-2xl bg-gray-100 shadow-sm
                 border border-gray-200 hover:shadow-lg transition-shadow duration-300
                 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-400"
      style={{ aspectRatio: "3/4" }}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.06, duration: 0.35 }}
      whileHover={{ y: -4 }}
      whileTap={{ scale: 0.98 }}
    >
      {item.media_url ? (
        <PosterMedia
          src={item.media_url}
          type={item.media_type}
          alt={item.title || "Event"}
          className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
      ) : (
        <div className="absolute inset-0 bg-gradient-to-br from-purple-100 via-violet-50 to-white flex items-center justify-center">
          <span className="text-6xl">📅</span>
        </div>
      )}

      {/* Gradient overlay */}
      <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />

      {/* Date pill */}
      {dateLabel && (
        <div className="absolute top-3 left-3 bg-purple-600 text-white text-[10px] font-bold
                        uppercase tracking-wide px-2.5 py-1 rounded-full">
          {dateLabel}
        </div>
      )}

      {/* Video indicator — media already plays inline above; this signals "tap for fullscreen" */}
      {item.media_type === "video" && (
        <div className="absolute top-3 right-3 w-8 h-8 rounded-full bg-black/50
                        backdrop-blur-sm flex items-center justify-center border border-white/20">
          <svg className="w-3.5 h-3.5 fill-white ml-0.5" viewBox="0 0 16 16">
            <path d="M6 4l6 4-6 4V4z" />
          </svg>
        </div>
      )}

      {/* Title */}
      <div className="absolute inset-x-0 bottom-0 p-4 text-left">
        {item.title && (
          <p className="font-display text-lg uppercase text-white leading-tight line-clamp-2">
            {item.title}
          </p>
        )}
        <div className="mt-1.5 h-0.5 w-6 bg-purple-400 group-hover:w-12 transition-all duration-300" />
      </div>
    </motion.button>
  );
}

/* ─── Events grid ────────────────────────────────────────────── */
function EventsGrid({ items, isLoading, onItemClick }) {
  if (isLoading) {
    return (
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 sm:gap-4 lg:gap-5">
        {Array.from({ length: 8 }).map((_, i) => (
          <div
            key={i}
            className="rounded-2xl bg-gray-100 animate-pulse"
            style={{ aspectRatio: "3/4", animationDelay: `${i * 0.07}s` }}
          />
        ))}
      </div>
    );
  }

  if (!items.length) {
    return (
      <div className="py-24 text-center">
        <p className="text-5xl mb-3">📅</p>
        <p className="text-gray-400 text-sm font-medium">No events posted yet.</p>
        <p className="text-gray-300 text-xs mt-1">Check back soon for upcoming tournaments and events.</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 sm:gap-4 lg:gap-5">
      {items.map((item, i) => (
        <EventCard key={item.id} item={item} index={i} onClick={() => onItemClick(i)} />
      ))}
    </div>
  );
}

/* ─── Gallery page ───────────────────────────────────────────── */
export default function Gallery() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [lightboxIndex, setLightboxIndex] = useState(null);

  const activeTab = searchParams.get("tab") || "basketball";
  const isSport = SPORT_TABS.has(activeTab);
  const isEvents = activeTab === "upcoming-events";

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [activeTab]);

  const handleSelect = (value) => {
    setSearchParams({ tab: value }, { replace: true });
    setLightboxIndex(null);
  };

  /* ── Queries ── */
  const { data: sportItems = [], isLoading: sportLoading } = useQuery({
    queryKey: ["gallery", "sports", activeTab],
    queryFn: () => galleryApi.getSportMedia(activeTab),
    select: (r) => r.data.data || [],
    staleTime: 1000 * 60 * 10,
    enabled: isSport,
  });

  // Always enabled (not gated on isEvents) — the first event's media also
  // doubles as the "Events" story bubble thumbnail up top, so it's needed
  // even before that tab is opened.
  const { data: eventItems = [], isLoading: eventsLoading } = useQuery({
    queryKey: ["gallery", "events"],
    queryFn: galleryApi.getEventMedia,
    select: (r) => r.data.data || [],
    staleTime: 1000 * 60 * 5,
  });

  const activeItems = isSport ? sportItems : eventItems;

  // Inject the first event's media as the "Events" bubble thumbnail
  const firstEvent = eventItems[0];
  const categories = CATEGORIES.map((cat) =>
    cat.value === "upcoming-events" && firstEvent?.media_url
      ? { ...cat, img: firstEvent.media_url, imgType: firstEvent.media_type }
      : cat
  );
  const activeCategory = categories.find((c) => c.value === activeTab);

  return (
    <PublicLayout padTop bgColor="#F9F8F5">

      {/* ── Page header ─────────────────────────────────── */}
      <div className="bg-white border-b border-gray-100">
        <div className="mx-auto max-w-3xl md:max-w-4xl lg:max-w-5xl xl:max-w-6xl px-4 sm:px-6 lg:px-8 pt-8 pb-6">
          <h1 className="font-display text-4xl sm:text-5xl uppercase text-[#191825] leading-none mb-1">
            Gallery
          </h1>
          <p className="text-gray-400 text-sm">
            SportZone Kathmandu · Photos & Videos
          </p>
        </div>

        {/* ── Story bubbles row ── */}
        <div className="mx-auto max-w-3xl md:max-w-4xl lg:max-w-5xl xl:max-w-6xl px-4 sm:px-6 lg:px-8 pb-5">
          <div className="flex items-start gap-5 sm:gap-8 overflow-x-auto scrollbar-none pb-1">
            {categories.map((cat) => (
              <StoryBubble
                key={cat.value}
                cat={cat}
                isActive={activeTab === cat.value}
                onClick={handleSelect}
              />
            ))}
          </div>
        </div>
      </div>

      {/* ── Active category label ────────────────────────── */}
      <div className="mx-auto max-w-3xl md:max-w-4xl lg:max-w-5xl xl:max-w-6xl px-4 sm:px-6 lg:px-8 py-5">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 10 }}
            transition={{ duration: 0.2 }}
            className="flex items-center gap-3"
          >
            <div
              className="w-1 h-6 rounded-full flex-shrink-0"
              style={{ background: activeCategory?.color || "#C8341A" }}
            />
            <div>
              <p
                className="font-display text-2xl uppercase leading-none"
                style={{ color: activeCategory?.color || "#C8341A" }}
              >
                {activeCategory?.label}
              </p>
              <p className="text-[11px] text-gray-400 font-medium mt-0.5">
                {isEvents
                  ? "Tournaments · Events · Posters"
                  : activeCategory?.value === "basketball"
                  ? "Court sessions · Drills · Tournaments"
                  : activeCategory?.value === "pickleball"
                  ? "Rallies · Mixers · Clinics"
                  : "Belt exams · Sparring · Forms"}
              </p>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* ── Content ─────────────────────────────────────── */}
      <div className="mx-auto max-w-3xl md:max-w-4xl lg:max-w-5xl xl:max-w-6xl px-4 sm:px-6 lg:px-8 pb-20">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
          >
            {isSport && (
              <MediaGrid
                items={sportItems}
                isLoading={sportLoading}
                skeletonCount={12}
                sport={activeTab}
              />
            )}

            {isEvents && (
              <>
                <EventsGrid
                  items={eventItems}
                  isLoading={eventsLoading}
                  onItemClick={(i) => setLightboxIndex(i)}
                />
                <GalleryLightbox
                  items={eventItems}
                  index={lightboxIndex}
                  onClose={() => setLightboxIndex(null)}
                  onPrev={() => setLightboxIndex((i) => (i <= 0 ? eventItems.length - 1 : i - 1))}
                  onNext={() => setLightboxIndex((i) => (i >= eventItems.length - 1 ? 0 : i + 1))}
                />
              </>
            )}
          </motion.div>
        </AnimatePresence>
      </div>

    </PublicLayout>
  );
}