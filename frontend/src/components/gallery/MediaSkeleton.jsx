// src/components/gallery/MediaSkeleton.jsx

/*
 * Horizontal shimmer sweep injected via a <style> tag so we don't
 * need to touch tailwind.config.js. Each card is staggered by 80 ms
 * to give a cascading "loading wave" feel rather than all cards
 * pulsing in unison.
 */
const SHIMMER_KEYFRAMES = `
  @keyframes gallery-shimmer {
    0%   { transform: translateX(-100%); }
    100% { transform: translateX(200%);  }
  }
  .gallery-shimmer-sweep {
    animation: gallery-shimmer 1.6s ease-in-out infinite;
  }
`;

export default function MediaSkeleton({ count = 8 }) {
  return (
    <>
      <style>{SHIMMER_KEYFRAMES}</style>
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="relative aspect-[4/3] w-full overflow-hidden rounded-xl bg-muted"
        >
          <div
            className="gallery-shimmer-sweep absolute inset-0"
            style={{
              background:
                "linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.05) 50%, transparent 100%)",
              animationDelay: `${i * 0.08}s`,
            }}
          />
        </div>
      ))}
    </>
  );
}