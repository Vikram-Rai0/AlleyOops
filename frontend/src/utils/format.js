/**
 * format.js (Production-Ready Version)
 * Safe, defensive, and scalable formatting utilities.
 */

// ── Shared Fallback ─────────────────────────────
const FALLBACK = "—";

// ── Date Formatting ─────────────────────────────
export function formatDate(dateStr) {
  if (!dateStr || typeof dateStr !== "string") return FALLBACK;

  const date = new Date(dateStr);

  if (isNaN(date.getTime())) return FALLBACK;

  return date.toLocaleDateString("en-NP", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

// ── Time Formatting ─────────────────────────────
export function formatTime(timeStr) {
  if (!timeStr || typeof timeStr !== "string" || !timeStr.includes(":")) {
    return FALLBACK;
  }

  const parts = timeStr.split(":").map(Number);

  if (parts.length < 2 || parts.some(isNaN)) return FALLBACK;

  const [h, m] = parts;

  const ampm = h >= 12 ? "PM" : "AM";
  const hour = h % 12 || 12;

  return `${hour}:${String(m).padStart(2, "0")} ${ampm}`;
}

// ── Currency Formatting ─────────────────────────
export function formatCurrency(amount) {
  if (amount === null || amount === undefined) return FALLBACK;

  const num = Number(amount);
  if (isNaN(num)) return FALLBACK;

  return `Rs. ${num.toLocaleString("en-NP")}`;
}

// ── Status Metadata (Optimized) ─────────────────
const STATUS_MAP = {
  pending:   { label: "Pending",   classes: "bg-amber-100 text-amber-800" },
  confirmed: { label: "Confirmed", classes: "bg-emerald-100 text-emerald-800" },
  completed: { label: "Completed", classes: "bg-blue-100 text-blue-800" },
  rejected:  { label: "Rejected",  classes: "bg-red-100 text-red-800" },
  available: { label: "Available", classes: "bg-emerald-100 text-emerald-800" },
  booked:    { label: "Booked",    classes: "bg-slate-200 text-slate-600" },
  active:    { label: "Active",    classes: "bg-emerald-100 text-emerald-800" },
  inactive:  { label: "Inactive",  classes: "bg-slate-200 text-slate-600" },
};

export function statusMeta(status) {
  if (!status || typeof status !== "string") {
    return { label: "Unknown", classes: "bg-slate-100 text-slate-600" };
  }

  const key = status.toLowerCase();

  return STATUS_MAP[key] || {
    label: status,
    classes: "bg-slate-100 text-slate-600",
  };
}

// ── Countdown Formatting ────────────────────────
export function formatCountdown(seconds) {
  const sec = Number(seconds);

  if (isNaN(sec) || sec <= 0) return "00:00";

  const m = Math.floor(sec / 60)
    .toString()
    .padStart(2, "0");

  const s = (sec % 60)
    .toString()
    .padStart(2, "0");

  return `${m}:${s}`;
}