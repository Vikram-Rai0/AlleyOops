import { motion } from "framer-motion";
import { format } from "date-fns";
import { Play } from "lucide-react";
import { transformCldUrl, getCldSrcSet } from "@/utils/cloudinary"; // ← add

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

  // ── Cloudinary-transformed URLs ──────────────────────────
  const rawSrc  = isVideo ? item.thumbnail_url : item.media_url;
  const thumbSrc = transformCldUrl(rawSrc, { w: 400, h: 300, fit: 'fill' });
  const srcSet   = getCldSrcSet(rawSrc, [400, 800]);           // ← responsive

  return (
    <motion.button
      type="button"
      onClick={onClick}
      className={[
        "group relative w-full overflow-hidden rounded-xl",
        "bg-muted aspect-[4/3]",
        "border border-white/[0.04]",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
      ].join(" ")}
      whileHover={{ scale: 1.025, y: -3 }}
      whileTap={{ scale: 0.97 }}
      transition={{ type: "spring", stiffness: 380, damping: 28 }}
      style={{ boxShadow: "0 2px 16px rgba(0,0,0,0.35)" }}
      aria-label={
        isVideo
          ? `Play video${eventLabel ? ` — ${eventLabel}` : ""}`
          : `View photo${eventLabel ? ` — ${eventLabel}` : ""}`
      }
    >
      <img
        src={thumbSrc}                      // ← transformed
        srcSet={srcSet}                     // ← responsive
        sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
        alt=""
        loading="lazy"
        decoding="async"
        width={400}
        height={300}
        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.06]"
      />

      {/* Everything below is unchanged */}
      <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
      <div aria-hidden="true" className="absolute inset-0 bg-black/0 transition-colors duration-300 group-hover:bg-black/20" />
      <div aria-hidden="true" className="absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100" style={{ boxShadow: `inset 0 -50px 70px ${glowColor}` }} />

      {isVideo && (
        <div aria-hidden="true" className="absolute inset-0 flex items-center justify-center">
          <motion.div className="flex h-14 w-14 items-center justify-center rounded-full border border-white/25 bg-white/10 backdrop-blur-md" whileHover={{ scale: 1.12 }} transition={{ type: "spring", stiffness: 500, damping: 25 }}>
            <Play className="ml-0.5 h-5 w-5 fill-white text-white" />
          </motion.div>
        </div>
      )}

      <span aria-hidden="true" className={["absolute right-2 top-2 rounded-md px-2 py-0.5", "text-[10px] font-bold uppercase tracking-widest text-white", "backdrop-blur-sm border border-white/10", isVideo ? "bg-crimson/70" : "bg-black/40"].join(" ")}>
        {isVideo ? "VID" : "IMG"}
      </span>

      {eventLabel && (
        <span className={["absolute bottom-2 left-2 rounded-lg px-2.5 py-1", "bg-black/55 backdrop-blur-md text-[11px] font-medium text-white", "border border-white/10"].join(" ")}>
          {eventLabel}
        </span>
      )}
    </motion.button>
  );
}