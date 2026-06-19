// src/utils/nst.js
//
// Nepal Standard Time helpers for the browser.
// UTC+05:45 · No DST · Browser-timezone independent.
//
// WHY: new Date().toISOString() returns UTC, which means between
// 00:00–05:44 NST the date string is *yesterday*. This breaks:
//   • getToday() in validate.js  → rejects valid bookings as "past"
//   • getDayOptions() in dateOptions.js → shows wrong day labels
//
// HOW: Same fixed-offset UTC math as the backend nst.js.

export const NST_OFFSET_MS = (5 * 60 + 45) * 60 * 1000; // 20 700 000 ms

/**
 * Returns "YYYY-MM-DD" in Nepal time.
 * @param {number} offsetDays  0 = today, 1 = tomorrow, 2 = day after
 */
export function nstDateStr(offsetDays = 0) {
  const d = new Date(Date.now() + NST_OFFSET_MS + offsetDays * 86_400_000);
  const y   = d.getUTCFullYear();
  const m   = String(d.getUTCMonth() + 1).padStart(2, "0");
  const day = String(d.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/**
 * Returns a plain JS Date whose UTC fields represent the current Nepal date/time.
 * Use .getUTCFullYear() / .getUTCMonth() / .getUTCDate() on the returned value.
 * @param {number} offsetDays
 */
export function nstDate(offsetDays = 0) {
  return new Date(Date.now() + NST_OFFSET_MS + offsetDays * 86_400_000);
}

/**
 * Parses a MySQL "YYYY-MM-DD HH:mm:ss" string — which is stored as
 * NST wall-clock time (via CONVERT_TZ on the backend) — into the
 * correct UTC epoch / JS Date.
 *
 * WHY: `new Date("2026-06-19 19:45:00")` is parsed by the browser as
 * *local* time, not NST. For an admin outside Kathmandu (or a server
 * with a different locale) this silently produces a wrong "X hrs ago".
 *
 * NOTE: If your MySQL driver auto-serializes datetimes as ISO strings
 * with a "Z" suffix (i.e. it's already telling JS "this is UTC"), do
 * NOT pass those through this function — they're already correct as
 * plain `new Date(str)`. This is only for naive "YYYY-MM-DD HH:mm:ss"
 * strings with no timezone marker, which is what raw mysql2 rows return.
 *
 * @param {string} mysqlDateStr  e.g. "2026-06-19 19:45:00"
 * @returns {Date} correct UTC-epoch Date object
 */
export function parseNST(mysqlDateStr) {
  if (!mysqlDateStr) return new Date(NaN);
  const iso = mysqlDateStr.includes("T") ? mysqlDateStr : mysqlDateStr.replace(" ", "T");
  const asIfUTC = new Date(iso.endsWith("Z") ? iso : iso + "Z");
  return new Date(asIfUTC.getTime() - NST_OFFSET_MS);
}