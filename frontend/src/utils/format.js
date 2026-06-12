/**
 * format.js (Production-Ready, NST-Aware)
 * Safe, defensive, and scalable formatting utilities.
 */

// ── Shared Fallback ─────────────────────────────────────────────
const FALLBACK = "—";

// ── Date Formatting ─────────────────────────────────────────────
/**
 * Formats a date-only string ("YYYY-MM-DD") for display.
 *
 * FIX: old code did new Date(dateStr) which parses "YYYY-MM-DD" as UTC
 * midnight. Parsing the parts directly avoids any TZ shift entirely for
 * calendar-date strings from MySQL.
 */
export function formatDate(dateStr) {
  if (!dateStr || typeof dateStr !== "string") return FALLBACK;

  const match = dateStr.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return FALLBACK;

  const [, y, m, d] = match.map(Number);
  const dt = new Date(y, m - 1, d); // local midnight — no UTC shift
  if (isNaN(dt.getTime())) return FALLBACK;

  return dt.toLocaleDateString("en-NP", {
    year:  "numeric",
    month: "long",
    day:   "numeric",
  });
}

/**
 * Converts a UTC datetime string to Nepal Time (UTC+05:45) for display.
 * Use for created_at / updated_at / booking timestamps stored as UTC.
 *
 * @param {string} isoStr  "2025-06-12T08:30:00.000Z" or "2025-06-12 08:30:00"
 */
export function formatDateTime(isoStr) {
  if (!isoStr) return FALLBACK;
  // MySQL DATETIME strings lack a TZ marker — append "Z" so the browser
  // parses them as UTC instead of local time.
  const normalized =
    typeof isoStr === "string" && !isoStr.includes("T")
      ? isoStr.replace(" ", "T") + "Z"
      : isoStr;
  const date = new Date(normalized);
  if (isNaN(date.getTime())) return FALLBACK;
  return date.toLocaleString("en-NP", {
    timeZone: "Asia/Kathmandu",
    year:     "numeric",
    month:    "short",
    day:      "numeric",
    hour:     "numeric",
    minute:   "2-digit",
    hour12:   true,
  });
}

// ── Time Formatting (12-hr) ─────────────────────────────────────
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

// ── Currency Formatting ─────────────────────────────────────────
export function formatCurrency(amount) {
  if (amount === null || amount === undefined) return FALLBACK;

  const num = Number(amount);
  if (isNaN(num)) return FALLBACK;

  return `Rs. ${num.toLocaleString("en-NP")}`;
}

// ── Status Metadata ─────────────────────────────────────────────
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
    label:   status,
    classes: "bg-slate-100 text-slate-600",
  };
}

// ── Countdown Formatting ────────────────────────────────────────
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