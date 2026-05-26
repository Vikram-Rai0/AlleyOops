
import { autoCompleteBookings, getSlotsByIds } from "../services/bookingService.js";
import { emitBookingUpdated, emitSlotsUpdated } from "../utils/socketEmitter.js";
import { invalidateBookingCaches } from "../utils/cache.js";
import logger from "../utils/logger.js";

export const runAutoComplete = async () => {
  try {
    const { processed, completedIds = [] } = await autoCompleteBookings();
    if (processed === 0) return;

    logger.info({ message: "autoComplete:ran", processed });

    for (const { id, displayId, status, slotIds } of completedIds) {
      emitBookingUpdated(id, displayId, status);

      if (slotIds?.length) {
        const slots = await getSlotsByIds(slotIds);
        emitSlotsUpdated(slots);
      }
    }

    if (completedIds.length > 0) {
      logger.info({ message: "autoComplete:emitted", count: completedIds.length });
      await invalidateBookingCaches();
    }
  } catch (err) {
    logger.error({ message: "autoComplete:failed", error: err.message, stack: err.stack });
  }
};