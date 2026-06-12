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

const NST_OFFSET_MS = (5 * 60 + 45) * 60 * 1000; // 20 700 000 ms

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