// src/components/gallery/MediaGrid.jsx
import { useState, useCallback } from "react";
import MediaCard from "./MediaCard";
import GalleryLightbox from "./GalleryLightbox";
import MediaSkeleton from "./MediaSkeleton";

export default function MediaGrid({
  items = [],
  isLoading = false,
  showEventDate = false,
  skeletonCount = 8,
}) {
  const [lightboxIndex, setLightboxIndex] = useState(null);

  const openLightbox  = useCallback((i) => setLightboxIndex(i), []);
  const closeLightbox = useCallback(() => setLightboxIndex(null), []);

  const goPrev = useCallback(() => {
    setLightboxIndex((i) => (i <= 0 ? items.length - 1 : i - 1));
  }, [items.length]);

  const goNext = useCallback(() => {
    setLightboxIndex((i) => (i >= items.length - 1 ? 0 : i + 1));
  }, [items.length]);

  if (isLoading) {
    return (
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
        <MediaSkeleton count={skeletonCount} />
      </div>
    );
  }

  if (!items.length) {
    return (
      <p className="py-16 text-center text-sm text-muted-foreground">
        No media yet.
      </p>
    );
  }

  return (
    <>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
        {items.map((item, i) => (
          <MediaCard
            key={item.id}
            item={item}
            onClick={() => openLightbox(i)}
            showEventDate={showEventDate}
          />
        ))}
      </div>

      <GalleryLightbox
        items={items}
        index={lightboxIndex}
        onClose={closeLightbox}
        onPrev={goPrev}
        onNext={goNext}
      />
    </>
  );
}// src/components/gallery/MediaGrid.jsx
import { useState, useCallback } from "react";
import MediaCard from "./MediaCard";
import GalleryLightbox from "./GalleryLightbox";
import MediaSkeleton from "./MediaSkeleton";

export default function MediaGrid({
  items = [],
  isLoading = false,
  showEventDate = false,
  skeletonCount = 8,
  sport = "basketball",        // ← add
}) {
  const [lightboxIndex, setLightboxIndex] = useState(null);

  const openLightbox  = useCallback((i) => setLightboxIndex(i), []);
  const closeLightbox = useCallback(() => setLightboxIndex(null), []);

  const goPrev = useCallback(() => {
    setLightboxIndex((i) => (i <= 0 ? items.length - 1 : i - 1));
  }, [items.length]);

  const goNext = useCallback(() => {
    setLightboxIndex((i) => (i >= items.length - 1 ? 0 : i + 1));
  }, [items.length]);

  if (isLoading) {
    return (
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
        <MediaSkeleton count={skeletonCount} />
      </div>
    );
  }

  if (!items.length) {
    return (
      <p className="py-16 text-center text-sm text-muted-foreground">
        No media yet.
      </p>
    );
  }

  return (
    <>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
        {items.map((item, i) => (
          <MediaCard
            key={item.id}
            item={item}
            onClick={() => openLightbox(i)}
            showEvent={showEventDate}  // ← was showEventDate, MediaCard expects showEvent
            sport={sport}              // ← add
          />
        ))}
      </div>

      <GalleryLightbox
        items={items}
        index={lightboxIndex}
        onClose={closeLightbox}
        onPrev={goPrev}
        onNext={goNext}
      />
    </>
  );
}