
import {
  autoCompleteBookings,
  getSlotsByIds,
  reconcileExpiringEsewaPayments,
} from "../services/bookingService.js";
import { emitBookingUpdated, emitSlotsUpdated } from "../utils/socketEmitter.js";
import { invalidateBookingCaches } from "../utils/cache.js";
import logger from "../utils/logger.js";

export const runAutoComplete = async () => {
  try {
    let reconciledPayments = [];
    try {
      reconciledPayments = await reconcileExpiringEsewaPayments();
    } catch (err) {
      logger.error({
        message: "eSewa payment reconciliation query failed",
        error: err.message,
      });
    }
    const { processed, completedIds = [] } = await autoCompleteBookings();
    if (processed === 0 && reconciledPayments.length === 0) return;

    logger.info({
      message: "autoComplete:ran",
      processed,
      reconciledPayments: reconciledPayments.length,
    });

    for (const { id, displayId, status, paymentStatus, slotIds } of [
      ...reconciledPayments,
      ...completedIds,
    ]) {
      emitBookingUpdated(id, displayId, status, paymentStatus);

      if (slotIds?.length) {
        const slots = await getSlotsByIds(slotIds);
        emitSlotsUpdated(slots);
      }
    }

    if (completedIds.length + reconciledPayments.length > 0) {
      logger.info({
        message: "autoComplete:emitted",
        count: completedIds.length + reconciledPayments.length,
      });
      await invalidateBookingCaches();
    }
  } catch (err) {
    logger.error({ message: "autoComplete:failed", error: err.message, stack: err.stack });
  }
};