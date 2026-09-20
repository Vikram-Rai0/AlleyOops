import { format } from "date-fns";
import { Play } from "lucide-react";
import { transformCldUrl, getCldSrcSet } from "@/utils/cloudinary";

const SPORT_GLOW = {
  basketball:        "rgba(249, 115, 22, 0.30)",
  pickleball:        "rgba(34,  197, 94, 0.28)",
  taekwondo:         "rgba(220, 20,  60, 0.28)",
  "upcoming-events": "rgba(139, 92,  246, 0.28)",
};

export default function MediaCard({ item, onClick, showEvent = false, sport = "basketball" }) {
  const isVideo   = item.media_type === "video";
  const eventLabel = showEvent && item.event_at
    ? format(new Date(item.event_at), "MMM d, h:mm a")
    : null;
  const glowColor = SPORT_GLOW[sport] ?? SPORT_GLOW.basketball;

  const rawSrc  = isVideo ? item.thumbnail_url : item.media_url;
  const thumbSrc = transformCldUrl(rawSrc, { w: 400, h: 300, fit: 'fill' });
  const srcSet   = getCldSrcSet(rawSrc, [400, 800]);

  return (
    <button
      type="button"
      onClick={onClick}
      className={[
        "group relative w-full overflow-hidden rounded-lg",
        "bg-muted aspect-[4/3]",
        "border border-border/40",
        "transition-transform duration-200 hover:-translate-y-0.5",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
      ].join(" ")}
      style={{ boxShadow: "var(--shadow-xs)" }}
      aria-label={
        isVideo
          ? `Play video${eventLabel ? ` — ${eventLabel}` : ""}`
          : `View photo${eventLabel ? ` — ${eventLabel}` : ""}`
      }
    >
      <img
        src={thumbSrc}
        srcSet={srcSet}
        sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
        alt=""
        loading="lazy"
        decoding="async"
        width={400}
        height={300}
        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
      />

      <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent" />
      <div aria-hidden="true" className="absolute inset-0 bg-black/0 transition-colors duration-200 group-hover:bg-black/15" />
      <div aria-hidden="true" className="absolute inset-0 opacity-0 transition-opacity duration-200 group-hover:opacity-100" style={{ boxShadow: `inset 0 -40px 60px ${glowColor}` }} />

      {isVideo && (
        <div aria-hidden="true" className="absolute inset-0 flex items-center justify-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-full border border-white/30 bg-black/45">
            <Play className="ml-0.5 h-5 w-5 fill-white text-white" />
          </div>
        </div>
      )}

      <span aria-hidden="true" className={["absolute right-2 top-2 rounded px-2 py-0.5", "text-[10px] font-bold uppercase tracking-widest text-white", "border border-white/15", isVideo ? "bg-crimson/85" : "bg-black/50"].join(" ")}>
        {isVideo ? "VID" : "IMG"}
      </span>

      {eventLabel && (
        <span className={["absolute bottom-2 left-2 rounded px-2.5 py-1", "bg-black/65 text-[11px] font-medium text-white", "border border-white/10"].join(" ")}>
          {eventLabel}
        </span>
      )}
    </button>
  );
}
