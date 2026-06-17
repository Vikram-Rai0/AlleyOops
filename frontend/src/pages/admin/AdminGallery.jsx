// src/pages/admin/AdminGallery.jsx
import { useState, useRef, useCallback } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import toast from "react-hot-toast";
import { Upload, Trash2, ImageIcon, Video, ChevronDown } from "lucide-react";
import { galleryApi } from "../../api/index";
import { useConfirm } from "../../components/ui/ConfirmDialog";
import { CRIMSON } from "../../constants/brand";

import { CategoryFilter } from "../../components/ui/CategoryFilter";



const ACCEPT = "image/jpeg,image/png,image/webp,video/mp4,video/quicktime,video/webm";
const PAGE_SIZE = 6;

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

// ── AdminMediaListItem ────────────────────────────────────────
// Compact row: small thumbnail + type/date info + delete action.
function AdminMediaListItem({ item, onDelete, showEventDate = false }) {
  const isVideo = item.media_type === "video";
  const imgSrc  = isVideo ? item.thumbnail_url : item.media_url;

  return (
    <div className="group flex items-center gap-2 rounded-md border border-border bg-card p-1.5 transition hover:bg-muted/40">
      {/* Thumbnail */}
      <div className="relative h-8 w-8 flex-shrink-0 overflow-hidden rounded bg-muted sm:h-9 sm:w-9">
        {imgSrc ? (
          <img
            src={imgSrc}
            alt=""
            loading="lazy"
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-muted-foreground">
            {isVideo ? <Video className="h-3.5 w-3.5" /> : <ImageIcon className="h-3.5 w-3.5" />}
          </div>
        )}
      </div>

      {/* Info */}
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          <span
            className={[
              "rounded px-1 py-0.5 text-[9px] font-bold uppercase leading-none",
              isVideo ? "bg-blue-600/10 text-blue-700" : "bg-muted text-foreground",
            ].join(" ")}
          >
            {isVideo ? "VID" : "IMG"}
          </span>
          {showEventDate && item.event_at && (
            <span className="truncate text-[11px] leading-none text-muted-foreground">
              {formatEventDate(item.event_at)}
            </span>
          )}
          {!showEventDate && (
            <span className="truncate text-[11px] leading-none text-muted-foreground">
              #{item.id}
            </span>
          )}
        </div>
      </div>

      {/* Delete button */}
      <button
        type="button"
        onClick={onDelete}
        aria-label="Delete media"
        className="grid h-6 w-6 flex-shrink-0 place-items-center rounded-full text-muted-foreground transition hover:bg-red-600 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400"
      >
        <Trash2 className="h-3 w-3" />
      </button>
    </div>
  );
}

// ── MediaList ─────────────────────────────────────────────────
// Shared list renderer with loading skeleton, empty state, and a
// client-side "Show more" reveal (no pagination params, no API change).
function MediaList({ items, isLoading, onDelete, showEventDate = false, emptyLabel }) {
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  if (isLoading) {
    return (
      <div className="space-y-1">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="flex items-center gap-2 rounded-md border border-border bg-card p-1.5">
            <div className="h-8 w-8 flex-shrink-0 animate-pulse rounded bg-muted sm:h-9 sm:w-9" />
            <div className="flex-1 space-y-1">
              <div className="h-2 w-10 animate-pulse rounded bg-muted" />
              <div className="h-2 w-20 animate-pulse rounded bg-muted" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (items.length === 0) {
    return <p className="py-10 text-center text-sm text-muted-foreground">{emptyLabel}</p>;
  }

  const visibleItems = items.slice(0, visibleCount);
  const remaining = items.length - visibleItems.length;

  return (
    <div className="space-y-1">
      <AnimatePresence initial={false}>
        {visibleItems.map((item) => (
          <motion.div
            key={item.id}
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97 }}
            transition={{ duration: 0.15 }}
          >
            <AdminMediaListItem
              item={item}
              onDelete={() => onDelete(item)}
              showEventDate={showEventDate}
            />
          </motion.div>
        ))}
      </AnimatePresence>

      {remaining > 0 && (
        <div className="flex justify-center pt-1.5">
          <button
            type="button"
            onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}
            className="inline-flex items-center gap-1.5 rounded-md border border-border px-3 py-1.5 text-xs font-medium text-foreground transition hover:bg-muted"
          >
            Show {Math.min(remaining, PAGE_SIZE)} more
            <ChevronDown className="h-3 w-3" />
          </button>
        </div>
      )}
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
   

      {/* Upload card */}
      <div className="rounded-lg border border-border bg-card p-5 shadow-card space-y-4">
        {/* Category select */}
        <div>
          <label className="label-eyebrow mb-1.5 block">Category</label>
          <CategoryFilter value={category} onChange={setCategory} />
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

      {/* Existing media list */}
      <div>
        <p className="label-eyebrow mb-3">
          {category.charAt(0).toUpperCase() + category.slice(1)} — {mediaItems.length} item{mediaItems.length !== 1 ? "s" : ""}
        </p>
        <MediaList
          key={category}
          items={mediaItems}
          isLoading={isLoading}
          onDelete={handleDelete}
          emptyLabel="No media yet."
        />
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

  // Minimum datetime-local value = now (prevents selecting past events).
  // Date.now() is impure, so it's wrapped in useState's lazy initializer,
  // which React guarantees runs exactly once at mount — not on every
  // render, and without the extra render+setState cycle an effect would add.
  const [nowLocal] = useState(() =>
    new Date(Date.now() + 5.75 * 60 * 60 * 1000)
      .toISOString()
      .slice(0, 16)
  );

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

      {/* Existing media list */}
      <div>
        <p className="label-eyebrow mb-3">
          All Event Media — {mediaItems.length} item{mediaItems.length !== 1 ? "s" : ""}
        </p>
        <MediaList
          items={mediaItems}
          isLoading={isLoading}
          onDelete={handleDelete}
          showEventDate
          emptyLabel="No event media yet."
        />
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