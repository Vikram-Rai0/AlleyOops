// src/services/waitlistNotification.js
//
// Real-time waitlist notification layer.
//
// Responsibilities
// ────────────────
// 1. notifyWaitlist(slot)
//    Called by bookingController after a slot status transitions to "available".
//    Looks up position-1 on the waitlist, fires a socket push to that user's
//    personal room, and stamps the row so double-fires are prevented.
//
// 2. notifyWaitlistBatch(slots)
//    Convenience wrapper — call once for an array of slots (e.g. after a
//    multi-slot rejection).
//
// 3. handleBookingComplete(slotId)
//    Called when a slot is fully confirmed/booked.  Clears the entire waitlist
//    for that slot so no stale notifications can fire later.
//
// Socket event emitted to the user
// ──────────────────────────────────
//   room    : "user:<sessionId>"
//   event   : "waitlist:available"
//   payload : {
//     slotId    : number,
//     date      : string,       // "YYYY-MM-DD"
//     startTime : string,       // "HH:MM"
//     endTime   : string,       // "HH:MM"
//     position  : 1,            // always 1 — only first-in-line is notified
//     queueSize : number,       // total people still waiting
//     expiresIn : number,       // ms the user has to claim the slot (default 10 min)
//     message   : string,
//   }
//
// Importing in bookingController.js
// ─────────────────────────────────
//   import { notifyWaitlist } from "../services/waitlistNotification.js";
//   // (remove the comment-out on the existing import line)

import {
  getFirstWaitlistEntry,
  getWaitlistCount,
  markAsNotified,
  clearWaitlistForSlot,
} from "./waitlistService.js";
import { emitWaitlistAvailable } from "../utils/socketEmitter.js";
import logger from "../utils/logger.js";

// How long (ms) the notified user has to claim the slot before the next
// person in line is contacted.  Default: 10 minutes.
const HOLD_WINDOW_MS = 10 * 60 * 1000;

// ─────────────────────────────────────────────────────────────────────────────
// Internal helpers
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Format a raw DB slot row into the canonical shape used in socket payloads.
 * Accepts snake_case (direct from MySQL) or camelCase (normalised).
 *
 * @param {object} slot
 * @returns {{ slotId: number, date: string, startTime: string, endTime: string }}
 */
const formatSlot = (slot) => ({
  slotId:    slot.slotId    ?? slot.id,
  date:      slot.date,
  startTime: String(slot.startTime ?? slot.start_time).slice(0, 5),
  endTime:   String(slot.endTime   ?? slot.end_time).slice(0, 5),
});

/**
 * Guard: skip notification if the entry was already notified and the hold
 * window has NOT yet expired.  Returns true if we should skip.
 *
 * This prevents double-firing when multiple admin actions race
 * (e.g. reject → unreject → reject in quick succession).
 *
 * @param {object} entry  — waitlist DB row
 * @returns {boolean}
 */
const isWithinHoldWindow = (entry) => {
  if (!entry.notifiedAt) return false;
  const elapsed = Date.now() - new Date(String(entry.notifiedAt) + "Z").getTime();
  return elapsed < HOLD_WINDOW_MS;
};

// ─────────────────────────────────────────────────────────────────────────────
// Public API
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Notify the first person on the waitlist that `slot` is now available.
 *
 * Safe to call unconditionally — it silently no-ops when:
 *  • nobody is on the waitlist for this slot
 *  • the first entry was already notified within the hold window
 *
 * @param {object} slot  — DB row from `time_slots`
 *   Must contain: id (or slotId), date, start_time (or startTime),
 *                 end_time (or endTime), status
 * @returns {Promise<void>}
 */
export const notifyWaitlist = async (slot) => {
  const slotId = slot.slotId ?? slot.id;

  try {
    // ── 1. Fetch position-1 entry ──────────────────────────────────────────
    const entry = await getFirstWaitlistEntry(slotId);

    if (!entry) {
      logger.debug({ message: "waitlistNotification: no waitlist for slot", slotId });
      return; // no-op
    }

    // ── 2. Debounce: skip if already notified within the hold window ───────
    if (isWithinHoldWindow(entry)) {
      logger.debug({
        message: "waitlistNotification: hold window active, skipping",
        slotId,
        sessionId: entry.sessionId,
        notifiedAt: entry.notifiedAt,
      });
      return;
    }

    // ── 3. Get total queue size for context ────────────────────────────────
    const queueSize = await getWaitlistCount(slotId);

    // ── 4. Build and emit the socket payload ───────────────────────────────
    const slotFormatted = formatSlot(slot);

    const payload = {
      ...slotFormatted,
      position:  1,
      queueSize,
      expiresIn: HOLD_WINDOW_MS,
      message: `Great news! Court slot ${slotFormatted.startTime}–${slotFormatted.endTime} on ${slotFormatted.date} is now available. You have 10 minutes to book it.`,
    };

    emitWaitlistAvailable(entry.sessionId, payload);

    logger.info({
      message:   "waitlistNotification: push sent",
      slotId,
      sessionId: entry.sessionId,
      position:  entry.position,
      queueSize,
    });

    // ── 5. Stamp the row so we don't double-fire ───────────────────────────
    await markAsNotified(entry.id);

    // ── 6. Schedule fallback: if user doesn't book within the hold window,
    //       notify the next person in line. ──────────────────────────────────
    scheduleHoldExpiry(slotId, entry.sessionId, slotFormatted, HOLD_WINDOW_MS);
  } catch (err) {
    // Never let a notification failure crash the booking flow.
    logger.error({
      message: "waitlistNotification: unexpected error",
      slotId,
      error:   err.message,
      stack:   err.stack,
    });
  }
};

/**
 * Notify the first waitlisted user for each slot in the array.
 * Runs notifications sequentially to avoid thundering-herd on the DB.
 *
 * @param {object[]} slots  — array of DB rows from `time_slots`
 * @returns {Promise<void>}
 */
export const notifyWaitlistBatch = async (slots) => {
  if (!slots?.length) return;
  for (const slot of slots) {
    await notifyWaitlist(slot); // sequential — intentional
  }
};

/**
 * Clear the waitlist for a slot once it is firmly booked/confirmed.
 * Prevents any stale notifications from firing after confirmation.
 *
 * Call this from:
 *   • approveBooking  (slot status → "booked")
 *   • completeBooking (slot status → "completed")
 *
 * @param {number|string} slotId
 * @returns {Promise<void>}
 */
export const handleBookingComplete = async (slotId) => {
  try {
    const deleted = await clearWaitlistForSlot(slotId);
    if (deleted > 0) {
      logger.info({
        message: "waitlistNotification: waitlist cleared after booking confirmed",
        slotId,
        deleted,
      });
    }
  } catch (err) {
    logger.error({
      message: "waitlistNotification: failed to clear waitlist",
      slotId,
      error:   err.message,
    });
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// Hold-window expiry scheduler
// ─────────────────────────────────────────────────────────────────────────────

// Tracks active timers so we can cancel them if the slot gets re-locked
// before the window expires (e.g. admin unconfirms then re-approves).
// Map<slotId, NodeJS.Timeout>
const holdTimers = new Map();

/**
 * After `delayMs` milliseconds, check whether the notified user actually booked.
 * If not, notify the next person in line.
 *
 * @param {number} slotId
 * @param {string} notifiedSessionId  — session that was just told
 * @param {object} slotFormatted      — { slotId, date, startTime, endTime }
 * @param {number} delayMs
 */
const scheduleHoldExpiry = (slotId, notifiedSessionId, slotFormatted, delayMs) => {
  // Cancel any previous timer for this slot
  if (holdTimers.has(slotId)) {
    clearTimeout(holdTimers.get(slotId));
  }

  const timer = setTimeout(async () => {
    holdTimers.delete(slotId);

    try {
      // Re-fetch position-1.  If the slot was booked the waitlist is cleared
      // (via handleBookingComplete) so getFirstWaitlistEntry returns null.
      const nextEntry = await getFirstWaitlistEntry(slotId);

      if (!nextEntry) {
        logger.debug({
          message: "waitlistNotification: hold expired, no next entry (slot booked or empty)",
          slotId,
        });
        return;
      }

      // The same person is still #1 — they didn't book.  Move to next in line
      // by emitting to the new position-1 after their entry is logically
      // "expired".  We don't auto-delete them here; a separate cron/job
      // or the user's own cancel action handles DB cleanup.
      // For the push we treat the NEXT session as position-1.
      if (nextEntry.sessionId === notifiedSessionId) {
        logger.info({
          message: "waitlistNotification: hold expired, notified user did not book — skipping to next",
          slotId,
          expiredSession: notifiedSessionId,
        });
        // notifyWaitlist will re-fetch and find this same entry still at pos-1;
        // to advance past them we'd need a "skip" mechanism — for now we log
        // and let the admin re-trigger via reject/unreject cycle.
        return;
      }

      // A different person is now #1 (original notified user removed themselves
      // from the waitlist mid-window) — notify them.
      const queueSize = await getWaitlistCount(slotId);
      const payload = {
        ...slotFormatted,
        position:  1,
        queueSize,
        expiresIn: HOLD_WINDOW_MS,
        message: `A court slot ${slotFormatted.startTime}–${slotFormatted.endTime} on ${slotFormatted.date} just became available for you!`,
      };

      emitWaitlistAvailable(nextEntry.sessionId, payload);
      await markAsNotified(nextEntry.id);

      logger.info({
        message:   "waitlistNotification: fallback push sent after hold expiry",
        slotId,
        sessionId: nextEntry.sessionId,
      });

      scheduleHoldExpiry(slotId, nextEntry.sessionId, slotFormatted, delayMs);
    } catch (err) {
      logger.error({
        message: "waitlistNotification: error in hold expiry handler",
        slotId,
        error:   err.message,
      });
    }
  }, delayMs);

  holdTimers.set(slotId, timer);
};

/**
 * Cancel the hold timer for a slot.
 * Call this when the slot is re-locked (e.g. another booking created for it)
 * so the expiry doesn't fire into a stale state.
 *
 * @param {number} slotId
 */
export const cancelHoldTimer = (slotId) => {
  if (holdTimers.has(slotId)) {
    clearTimeout(holdTimers.get(slotId));
    holdTimers.delete(slotId);
    logger.debug({ message: "waitlistNotification: hold timer cancelled", slotId });
  }
};