// src/pages/admin/AdminGallery.jsx
import { useState, useRef, useCallback } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import toast from "react-hot-toast";
import { Upload, Trash2, ImageIcon, Video } from "lucide-react";
import { galleryApi } from "../../api/index";
import { useConfirm } from "../../components/ui/ConfirmDialog";
import { CRIMSON } from "../../constants/brand";

// ── Helpers ───────────────────────────────────────────────────
const SPORT_CATEGORIES = ["basketball", "pickleball", "taekwondo"];

const ACCEPT = "image/jpeg,image/png,image/webp,video/mp4,video/quicktime,video/webm";

function formatEventDate(str) {
  if (!str) return "";
  const d = new Date(str);
  if (isNaN(d)) return str;
  return d.toLocaleString("en-GB", {
    day: "numeric", month: "short", year: "numeric",
    hour: "2-digit", minute: "2-digit", hour12: true,
  });
}

// ── UploadProgress ────────────────────────────────────────────
function UploadProgress({ progress }) {
  if (progress === null) return null;
  return (
    <div className="mt-2 w-full">
      <div className="mb-1 flex items-center justify-between text-xs text-muted-foreground">
        <span>Uploading…</span>
        <span>{progress}%</span>
      </div>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
        <motion.div
          className="h-full rounded-full bg-crimson"
          initial={{ width: 0 }}
          animate={{ width: `${progress}%` }}
          transition={{ ease: "linear" }}
        />
      </div>
    </div>
  );
}

// ── AdminMediaCard ────────────────────────────────────────────
function AdminMediaCard({ item, onDelete, showEventDate = false }) {
  const isVideo = item.media_type === "video";
  const imgSrc  = isVideo ? item.thumbnail_url : item.media_url;

  return (
    <div className="group relative aspect-square w-full overflow-hidden rounded-lg bg-muted">
      {imgSrc ? (
        <img
          src={imgSrc}
          alt=""
          loading="lazy"
          className="h-full w-full object-cover"
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center text-muted-foreground">
          {isVideo ? <Video className="h-8 w-8" /> : <ImageIcon className="h-8 w-8" />}
        </div>
      )}

      {/* Type badge */}
      <span
        className={[
          "absolute right-1.5 top-1.5 rounded px-1.5 py-0.5 text-[10px] font-bold uppercase",
          isVideo ? "bg-blue-600/80 text-white" : "bg-black/40 text-white",
        ].join(" ")}
      >
        {isVideo ? "VID" : "IMG"}
      </span>

      {/* Event date badge */}
      {showEventDate && item.event_at && (
        <span className="absolute bottom-1.5 left-1.5 rounded bg-black/60 px-1.5 py-0.5 text-[11px] text-white">
          {formatEventDate(item.event_at)}
        </span>
      )}

      {/* Delete button — appears on hover */}
      <button
        type="button"
        onClick={onDelete}
        aria-label="Delete media"
        className="absolute right-1.5 bottom-1.5 grid h-8 w-8 place-items-center rounded-full bg-red-600 text-white opacity-0 shadow transition group-hover:opacity-100 hover:bg-red-700 focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400"
      >
        <Trash2 className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

// ── SportUploadPanel ──────────────────────────────────────────
function SportUploadPanel() {
  const [category, setCategory]   = useState("basketball");
  const [file, setFile]           = useState(null);
  const [progress, setProgress]   = useState(null);
  const fileInputRef              = useRef(null);
  const qc                        = useQueryClient();
  const { confirm, ConfirmUI }    = useConfirm();

  // Fetch existing media for selected category
  const { data: mediaItems = [], isLoading } = useQuery({
    queryKey: ["admin-gallery-sports", category],
    queryFn:  () => galleryApi.getAdminSportMedia(category),
    select:   (r) => r.data.data || [],
    staleTime: 0,
  });

  const uploadMut = useMutation({
    mutationFn: (formData) =>
      galleryApi.uploadSportMedia(formData, (e) => {
        if (e.total) setProgress(Math.round((e.loaded / e.total) * 100));
      }),
    onSuccess: () => {
      toast.success("Media uploaded!");
      setFile(null);
      setProgress(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
      qc.invalidateQueries({ queryKey: ["admin-gallery-sports", category] });
      qc.invalidateQueries({ queryKey: ["gallery", "sports", category] });
    },
    onError: (err) => {
      setProgress(null);
      toast.error(err.response?.data?.message || "Upload failed.");
    },
  });

  const deleteMut = useMutation({
    mutationFn: (id) => galleryApi.deleteSportMedia(id),
    onSuccess: () => {
      toast.success("Deleted.");
      qc.invalidateQueries({ queryKey: ["admin-gallery-sports", category] });
      qc.invalidateQueries({ queryKey: ["gallery", "sports", category] });
    },
    onError: (err) => toast.error(err.response?.data?.message || "Delete failed."),
  });

  const handleUpload = () => {
    if (!file) return toast.error("Please select a file.");
    const fd = new FormData();
    fd.append("media", file);
    fd.append("category", category);
    uploadMut.mutate(fd);
  };

  const handleDelete = useCallback(async (item) => {
    const ok = await confirm({
      title: "Delete Media",
      message: "This will permanently remove the file from Cloudinary and cannot be undone.",
      confirmLabel: "Delete",
    });
    if (ok) deleteMut.mutate(item.id);
  }, [confirm, deleteMut]);

  return (
    <section className="space-y-5">
      {ConfirmUI}
      <div>
        <h2 className="font-display text-2xl tracking-wide">Sports Gallery</h2>
        <p className="mt-0.5 text-sm text-muted-foreground">
          Upload photos and videos for each sport.
        </p>
      </div>

      {/* Upload card */}
      <div className="rounded-lg border border-border bg-card p-5 shadow-card space-y-4">
        {/* Category select */}
        <div>
          <label className="label-eyebrow mb-1.5 block">Category</label>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="h-9 w-full rounded-lg border border-input bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring sm:w-48"
          >
            {SPORT_CATEGORIES.map((c) => (
              <option key={c} value={c} className="capitalize">
                {c.charAt(0).toUpperCase() + c.slice(1)}
              </option>
            ))}
          </select>
        </div>

        {/* File input */}
        <div>
          <label className="label-eyebrow mb-1.5 block">File</label>
          <input
            ref={fileInputRef}
            type="file"
            accept={ACCEPT}
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            className="block w-full text-sm text-muted-foreground file:mr-3 file:rounded-md file:border-0 file:bg-muted file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-foreground hover:file:bg-muted/80"
          />
          <p className="mt-1 text-[11px] text-muted-foreground">
            JPEG, PNG, WebP, MP4, MOV, WebM · Image max 10 MB · Video max 100 MB / 60 sec
          </p>
        </div>

        {/* Progress */}
        <UploadProgress progress={progress} />

        {/* Upload button */}
        <button
          type="button"
          onClick={handleUpload}
          disabled={uploadMut.isPending || !file}
          className="inline-flex items-center gap-2 rounded-lg px-5 py-2 text-sm font-semibold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
          style={{ background: CRIMSON }}
        >
          <Upload className="h-4 w-4" />
          {uploadMut.isPending ? "Uploading…" : "Upload"}
        </button>
      </div>

      {/* Existing media grid */}
      <div>
        <p className="label-eyebrow mb-3">
          {category.charAt(0).toUpperCase() + category.slice(1)} — {mediaItems.length} item{mediaItems.length !== 1 ? "s" : ""}
        </p>
        {isLoading ? (
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="aspect-square animate-pulse rounded-lg bg-muted" />
            ))}
          </div>
        ) : mediaItems.length === 0 ? (
          <p className="py-10 text-center text-sm text-muted-foreground">No media yet.</p>
        ) : (
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
            <AnimatePresence initial={false}>
              {mediaItems.map((item) => (
                <motion.div
                  key={item.id}
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ duration: 0.15 }}
                >
                  <AdminMediaCard
                    item={item}
                    onDelete={() => handleDelete(item)}
                  />
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}
      </div>
    </section>
  );
}

// ── EventUploadPanel ──────────────────────────────────────────
function EventUploadPanel() {
  const [eventAt, setEventAt]     = useState("");
  const [file, setFile]           = useState(null);
  const [progress, setProgress]   = useState(null);
  const fileInputRef              = useRef(null);
  const qc                        = useQueryClient();
  const { confirm, ConfirmUI }    = useConfirm();

  const { data: mediaItems = [], isLoading } = useQuery({
    queryKey: ["admin-gallery-events"],
    queryFn:  galleryApi.getAdminEventMedia,
    select:   (r) => r.data.data || [],
    staleTime: 0,
  });

  const uploadMut = useMutation({
    mutationFn: (formData) =>
      galleryApi.uploadEventMedia(formData, (e) => {
        if (e.total) setProgress(Math.round((e.loaded / e.total) * 100));
      }),
    onSuccess: () => {
      toast.success("Event media uploaded!");
      setFile(null);
      setEventAt("");
      setProgress(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
      qc.invalidateQueries({ queryKey: ["admin-gallery-events"] });
      qc.invalidateQueries({ queryKey: ["gallery", "events"] });
    },
    onError: (err) => {
      setProgress(null);
      toast.error(err.response?.data?.message || "Upload failed.");
    },
  });

  const deleteMut = useMutation({
    mutationFn: (id) => galleryApi.deleteEventMedia(id),
    onSuccess: () => {
      toast.success("Deleted.");
      qc.invalidateQueries({ queryKey: ["admin-gallery-events"] });
      qc.invalidateQueries({ queryKey: ["gallery", "events"] });
    },
    onError: (err) => toast.error(err.response?.data?.message || "Delete failed."),
  });

  const handleUpload = () => {
    if (!file)    return toast.error("Please select a file.");
    if (!eventAt) return toast.error("Please set an event date and time.");

    // Convert datetime-local value to ISO 8601 with offset so the backend
    // Zod schema (.datetime({ offset: true })) accepts it.
    // datetime-local gives "2026-07-04T19:00" — we append "+05:45" for NST.
    const isoWithOffset = `${eventAt}:00+05:45`;

    const fd = new FormData();
    fd.append("media", file);
    fd.append("event_at", isoWithOffset);
    uploadMut.mutate(fd);
  };

  const handleDelete = useCallback(async (item) => {
    const ok = await confirm({
      title: "Delete Event Media",
      message: "This will permanently remove the file from Cloudinary.",
      confirmLabel: "Delete",
    });
    if (ok) deleteMut.mutate(item.id);
  }, [confirm, deleteMut]);

  // Minimum datetime-local value = now (prevents selecting past events)
  const nowLocal = new Date(Date.now() + 5.75 * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 16);

  return (
    <section className="space-y-5">
      {ConfirmUI}
      <div>
        <h2 className="font-display text-2xl tracking-wide">Events Gallery</h2>
        <p className="mt-0.5 text-sm text-muted-foreground">
          Upload event media. Items disappear automatically after the event date passes.
        </p>
      </div>

      {/* Upload card */}
      <div className="rounded-lg border border-border bg-card p-5 shadow-card space-y-4">
        {/* Datetime input */}
        <div>
          <label className="label-eyebrow mb-1.5 block" htmlFor="event-at">
            Event Date &amp; Time
          </label>
          <input
            id="event-at"
            type="datetime-local"
            value={eventAt}
            min={nowLocal}
            onChange={(e) => setEventAt(e.target.value)}
            className="h-9 w-full rounded-lg border border-input bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring sm:w-64"
          />
        </div>

        {/* File input */}
        <div>
          <label className="label-eyebrow mb-1.5 block">File</label>
          <input
            ref={fileInputRef}
            type="file"
            accept={ACCEPT}
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            className="block w-full text-sm text-muted-foreground file:mr-3 file:rounded-md file:border-0 file:bg-muted file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-foreground hover:file:bg-muted/80"
          />
          <p className="mt-1 text-[11px] text-muted-foreground">
            JPEG, PNG, WebP, MP4, MOV, WebM · Image max 10 MB · Video max 100 MB / 60 sec
          </p>
        </div>

        {/* Progress */}
        <UploadProgress progress={progress} />

        {/* Upload button */}
        <button
          type="button"
          onClick={handleUpload}
          disabled={uploadMut.isPending || !file || !eventAt}
          className="inline-flex items-center gap-2 rounded-lg px-5 py-2 text-sm font-semibold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
          style={{ background: CRIMSON }}
        >
          <Upload className="h-4 w-4" />
          {uploadMut.isPending ? "Uploading…" : "Upload"}
        </button>
      </div>

      {/* Existing media grid */}
      <div>
        <p className="label-eyebrow mb-3">
          All Event Media — {mediaItems.length} item{mediaItems.length !== 1 ? "s" : ""}
        </p>
        {isLoading ? (
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="aspect-square animate-pulse rounded-lg bg-muted" />
            ))}
          </div>
        ) : mediaItems.length === 0 ? (
          <p className="py-10 text-center text-sm text-muted-foreground">No event media yet.</p>
        ) : (
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
            <AnimatePresence initial={false}>
              {mediaItems.map((item) => (
                <motion.div
                  key={item.id}
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ duration: 0.15 }}
                >
                  <AdminMediaCard
                    item={item}
                    onDelete={() => handleDelete(item)}
                    showEventDate
                  />
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}
      </div>
    </section>
  );
}

// ── Main AdminGallery ─────────────────────────────────────────
export default function AdminGallery() {
  return (
    <div className="space-y-10">
      {/* Page header */}
      <div className="hidden md:block">
        <span className="label-eyebrow">Content</span>
        <h1 className="mt-1 font-display text-4xl tracking-wide">Gallery</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Manage photos and videos for sports courts and upcoming events.
        </p>
      </div>
      <div className="md:hidden">
        <span className="label-eyebrow">Content</span>
        <h1 className="mt-1 font-display text-3xl tracking-wide">Gallery</h1>
      </div>

      {/* Divider between sections */}
      <SportUploadPanel />
      <hr className="border-border" />
      <EventUploadPanel />
    </div>
  );
}