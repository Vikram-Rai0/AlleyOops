// src/utils/nst.js
//
// Nepal Standard Time helpers for Node.js
// UTC+05:45 · No DST · No server-timezone dependency
//
// WHY: Without TZ=Asia/Kathmandu set on the Railway dyno, Node runs in UTC.
// Between 00:00 and 05:44 NST (= the previous UTC day), any call to
// new Date() returns the wrong calendar day. This module computes the
// correct NST date/time using only fixed UTC-math — no locale, no Intl,
// no env var required.
//
// HOW: Add the fixed NST offset (5h 45m = 20 700 000 ms) to Date.now(),
// then read UTC fields on that shifted timestamp. The result is always the
// correct NST wall-clock date and time regardless of the server's TZ env.

export const NST_OFFSET_MS = (5 * 60 + 45) * 60 * 1000; // 20 700 000 ms

/**
 * Returns a Date whose UTC fields represent the current Nepal time.
 * @param {number} offsetDays - Optional day offset (1 = tomorrow NST, etc.)
 */
export function nstNow(offsetDays = 0) {
  return new Date(Date.now() + NST_OFFSET_MS + offsetDays * 86_400_000);
}

/**
 * Returns "YYYY-MM-DD" in Nepal time.
 * @param {number} offsetDays
 */
export function nstDateStr(offsetDays = 0) {
  const d = nstNow(offsetDays);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, "0");
  const day = String(d.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/**
 * Returns "HH:MM" (24-hr) in Nepal time.
 */
export function nstTimeStr() {
  const d = nstNow();
  return (
    String(d.getUTCHours()).padStart(2, "0") +
    ":" +
    String(d.getUTCMinutes()).padStart(2, "0")
  );
}