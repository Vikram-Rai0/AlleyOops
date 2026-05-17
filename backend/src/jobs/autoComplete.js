// src/jobs/autoComplete.js
// Wraps the existing autoCompleteBookings service function with socket
// emissions so the admin panel and public slot board update automatically
// when the cron fires.
//
// USAGE in your cron setup:
//   import { runAutoComplete } from "./src/jobs/autoComplete.js";
//   setInterval(runAutoComplete, 60_000);   // every minute

import { autoCompleteBookings } from "../services/bookingService.js";
import { emitBookingUpdated, emitSlotsUpdated } from "../utils/socketEmitter.js";
import pool from "../config/database.js";
import logger from "../utils/logger.js";

export const runAutoComplete = async () => {
  try {
    const { processed, completedIds = [] } = await autoCompleteBookings();
    if (processed === 0) return;

    // For each auto-completed booking, emit the new status and free slots
    for (const { id, displayId, status, slotIds } of completedIds) {
      emitBookingUpdated(id, displayId, status);

      if (slotIds?.length) {
        const ph = slotIds.map(() => "?").join(",");
        const [slots] = await pool.execute(
          `SELECT id, date, start_time, end_time, status FROM time_slots WHERE id IN (${ph})`,
          slotIds,
        );
        emitSlotsUpdated(slots);
      }
    }

    logger.info({ message: "autoComplete:emitted", processed });
  } catch (err) {
    logger.error({ message: "autoComplete:failed", err: err.message });
  }
};

// ── PATCH to bookingService.autoCompleteBookings ──────────────
// Your existing autoCompleteBookings returns { processed }.
// For socket emissions we also need the IDs + slot IDs.
// Add this to the return value in bookingService.js:
//
//   return {
//     processed,
//     completedIds: expired.map((b) => ({
//       id:        b.id,
//       displayId: toDisplayId(b.id),
//       status:    b.status === "confirmed" ? "completed" : "auto_completed",
//       slotIds:   /* collect from bsRows inside the loop */,
//     })),
//   };
//
// The full patched return block is shown in bookingService.autocomplete.patch.