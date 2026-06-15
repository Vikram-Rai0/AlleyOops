// src/pages/Gallery.jsx
import { useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { galleryApi } from "../api/index";
import GalleryTabs from "../components/gallery/GalleryTabs";
import MediaGrid from "../components/gallery/MediaGrid";
import PublicLayout from "../layouts/PublicLayout";

const SPORT_TABS = new Set(["basketball", "pickleball", "taekwondo"]);

export default function Gallery() {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get("tab") || "basketball";

  const handleTabChange = (tab) => {
    setSearchParams({ tab }, { replace: true });
  };

  const isSport  = SPORT_TABS.has(activeTab);
  const isEvents = activeTab === "upcoming-events";

  // ── Sports query ──────────────────────────────────────────
  const { data: sportData, isLoading: sportLoading } = useQuery({
    queryKey:  ["gallery", "sports", activeTab],
    queryFn:   () => galleryApi.getSportMedia(activeTab),
    select:    (r) => r.data.data || [],
    staleTime: 1000 * 60 * 10,   // 10 min — matches Redis TTL
    enabled:   isSport,
  });

  // ── Events query ──────────────────────────────────────────
  const { data: eventsData, isLoading: eventsLoading } = useQuery({
    queryKey:  ["gallery", "events"],
    queryFn:   galleryApi.getEventMedia,
    select:    (r) => r.data.data || [],
    staleTime: 1000 * 60 * 5,    // 5 min
    enabled:   isEvents,
  });

  const items     = isSport ? (sportData || []) : (eventsData || []);
  const isLoading = isSport ? sportLoading : eventsLoading;

  return (
    // darkHero=true: hero section is dark full-bleed, handles its own pt-[70px]
    <PublicLayout darkHero>

      {/* ── Hero ──────────────────────────────────────────── */}
      <section
        aria-labelledby="gallery-heading"
        className="bg-[#191825] text-white pt-[70px]"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-10 py-16 sm:py-20 md:py-24">
          <span className="label-eyebrow text-white/60">SportZone Kathmandu</span>
          <h1
            id="gallery-heading"
            className="mt-2 font-display text-5xl uppercase leading-[0.92] tracking-wide
                       sm:text-6xl md:text-7xl"
          >
            Gallery.
          </h1>
          <p className="mt-4 max-w-xl text-white/70 text-sm sm:text-base leading-relaxed">
            Photos and videos from our courts and upcoming events.
          </p>
        </div>
      </section>

      {/* ── Content ───────────────────────────────────────── */}
      <section
        aria-label="Gallery content"
        className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-10 py-10 sm:py-14 space-y-6"
      >
        <GalleryTabs active={activeTab} onChange={handleTabChange} />
        <MediaGrid
          items={items}
          isLoading={isLoading}
          showEventDate={isEvents}
          skeletonCount={8}
          sport={activeTab}
        />
      </section>

    </PublicLayout>
  );
}