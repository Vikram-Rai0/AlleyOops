// src/controllers/bookingController.js
import * as bookingService from "../services/bookingService.js";
import * as R from "../utils/response.js";
import {
  emitSlotsUpdated,
  emitBookingNew,
  emitBookingUpdated,
  emitNotification,
} from "../utils/socketEmitter.js";
import { createNotification } from "../services/notificationService.js";
import { writeAudit } from "../services/auditService.js";
import { invalidateBookingCaches } from "../utils/cache.js";
import logger from "../utils/logger.js";

// ── Helpers ───────────────────────────────────────────────────

/**
 * Parse slot_ids from a booking row into a clean integer array.
 * FIX: filter out NaN/0/negatives that result from malformed CSV values
 * like "12,," or "" which produce NaN after Number().
 */
const parseSlotIds = (slotIds) =>
  String(slotIds ?? "")
    .split(",")
    .map(Number)
    .filter((n) => Number.isInteger(n) && n > 0);

const formatDate = (d) => (d ? String(d).slice(0, 10) : "");

const buildBookingNotification = (booking, result) => {
  const sportLabel = booking?.sport_type === "basketball" ? "🏀 Basketball" : "🏓 Pickleball";
  const timeLabel = booking?.requested_time
    ? String(booking.requested_time).slice(0, 5)
    : "—";
  const dateLabel = formatDate(booking?.requested_date);
  return {
    type: "booking_new",
    title: `New booking from ${booking?.name ?? "a customer"}`,
    message: `${sportLabel} · ${dateLabel} at ${timeLabel} · ${booking?.duration ?? 1}h`,
    metadata: {
      bookingId: result.bookingId,
      displayId: result.displayId,
      name: booking?.name,
      phone: booking?.phone,
      sport_type: booking?.sport_type,
      requested_date: dateLabel,
      requested_time: timeLabel,
      duration: booking?.duration,
    },
  };
};

// ── Public ────────────────────────────────────────────────────

// POST /api/bookings
export const createBooking = async (req, res, next) => {
  try {
    const result = await bookingService.createBooking(req.body);

    // FIX: Invalidate cache BEFORE emitting socket events.
    // Previously invalidateBookingCaches() ran last, causing a race where
    // the socket event triggered a client refetch that hit the still-warm
    // cache and received stale slot statuses.
    await invalidateBookingCaches();

    // Broadcast newly-locked slots to all visitors
    if (result.slotIds?.length) {
      const slots = await bookingService.getSlotsByIds(result.slotIds);
      emitSlotsUpdated(slots);
    }

    // Push new booking card to admin feed
    const booking = await bookingService.getBookingById(result.bookingId);
    if (booking) emitBookingNew(booking);

    // Persist + real-time push notification to admins
    try {
      const notifPayload = buildBookingNotification(booking ?? req.body, result);
      const saved = await createNotification(notifPayload);
      emitNotification(saved);
    } catch (notifErr) {
      logger.error({ message: "Failed to create notification", error: notifErr.message, bookingId: result?.bookingId });
    }

    await writeAudit({
      tableName: "bookings",
      recordId: result.bookingId,
      action: "INSERT",
      changedBy: null,
      newData: { status: "pending", bookingId: result.bookingId },
    });

    return R.created(res, result, "Booking submitted. We'll confirm within 24 hours.");
  } catch (err) {
    next(err);
  }
};

// ── Admin ─────────────────────────────────────────────────────

// GET /api/admin/bookings
export const getAllBookings = async (req, res, next) => {
  try {// src/controllers/bookingController.js
import * as bookingService from "../services/bookingService.js";
import * as R from "../utils/response.js";
import {
  emitSlotsUpdated,
  emitBookingNew,
  emitBookingUpdated,
  emitNotification,
} from "../utils/socketEmitter.js";
import { createNotification } from "../services/notificationService.js";
import { writeAudit } from "../services/auditService.js";
import { invalidateBookingCaches } from "../utils/cache.js";
import logger from "../utils/logger.js";

// ── Helpers ───────────────────────────────────────────────────

/**
 * Parse slot_ids from a booking row into a clean integer array.
 * Filters out NaN/0/negatives from malformed CSV values like "12,," or "".
 */
const parseSlotIds = (slotIds) =>
  String(slotIds ?? "")
    .split(",")
    .map(Number)
    .filter((n) => Number.isInteger(n) && n > 0);

const formatDate = (d) => (d ? String(d).slice(0, 10) : "");

const buildBookingNotification = (booking, result) => {
  const sportLabel =
    booking?.sport_type === "basketball" ? "🏀 Basketball" : "🏓 Pickleball";
  const timeLabel = booking?.requested_time
    ? String(booking.requested_time).slice(0, 5)
    : "—";
  const dateLabel = formatDate(booking?.requested_date);
  return {
    type: "booking_new",
    title: `New booking from ${booking?.name ?? "a customer"}`,
    message: `${sportLabel} · ${dateLabel} at ${timeLabel} · ${booking?.duration ?? 1}h`,
    metadata: {
      bookingId: result.bookingId,
      displayId: result.displayId,
      name: booking?.name,
      phone: booking?.phone,
      sport_type: booking?.sport_type,
      requested_date: dateLabel,
      requested_time: timeLabel,
      duration: booking?.duration,
    },
  };
};

// ── Public ────────────────────────────────────────────────────

// POST /api/bookings
export const createBooking = async (req, res, next) => {
  try {
    const result = await bookingService.createBooking(req.body);

    // Invalidate cache BEFORE emitting socket events so any client
    // refetch triggered by the socket hits fresh data.
    await invalidateBookingCaches();

    // Broadcast newly-locked slots to all visitors
    if (result.slotIds?.length) {
      const slots = await bookingService.getSlotsByIds(result.slotIds);
      emitSlotsUpdated(slots);
    }

    // Push new booking card to admin feed
    const booking = await bookingService.getBookingById(result.bookingId);
    if (booking) emitBookingNew(booking);

    // Persist + real-time push notification to admins
    try {
      const notifPayload = buildBookingNotification(booking ?? req.body, result);
      const saved = await createNotification(notifPayload);
      emitNotification(saved);
    } catch (notifErr) {
      logger.error({
        message: "Failed to create notification",
        error: notifErr.message,
        bookingId: result?.bookingId,
      });
    }

    await writeAudit({
      tableName: "bookings",
      recordId: result.bookingId,
      action: "INSERT",
      changedBy: null,
      newData: { status: "pending", bookingId: result.bookingId },
    });

    return R.created(
      res,
      result,
      "Booking submitted. We'll confirm within 24 hours.",
    );
  } catch (err) {
    next(err);
  }
};

// ── Admin ─────────────────────────────────────────────────────

// GET /api/admin/bookings
export const getAllBookings = async (req, res, next) => {
  try {
    const { status, sport_type, search, page, limit, date } = req.query;
    const { bookings, pagination } = await bookingService.listBookings({
      status,
      sport_type,
      search,
      page,
      limit,
      date,
    });
    return R.paginated(res, bookings, pagination, "Bookings fetched.");
  } catch (err) {
    next(err);
  }
};

// GET /api/admin/bookings/:id
export const getBooking = async (req, res, next) => {
  try {
    const booking = await bookingService.getBookingById(req.params.id);
    if (!booking) return R.notFound(res, "Booking not found.");
    return R.ok(res, booking);
  } catch (err) {
    next(err);
  }
};

// PATCH /api/admin/bookings/:id/approve  (pending → confirmed)
export const approveBooking = async (req, res, next) => {
  try {
    const before = await bookingService.getBookingById(req.params.id);
    const result = await bookingService.approveBooking(
      req.params.id,
      req.body.court_id,
    );

    await invalidateBookingCaches();

    const booking = await bookingService.getBookingById(req.params.id);
    if (booking?.slot_ids) {
      const slotIds = parseSlotIds(booking.slot_ids);
      if (slotIds.length) {
        const slots = await bookingService.getSlotsByIds(slotIds);
        emitSlotsUpdated(slots);
      }
    }

    emitBookingUpdated(result.id, result.displayId, result.status);
    await writeAudit({
      tableName: "bookings",
      recordId: result.id,
      action: "UPDATE",
      changedBy: req.session?.username ?? null,
      oldData: { status: before?.status },
      newData: { status: result.status },
    });
    return R.ok(res, result, "Booking confirmed.");
  } catch (err) {
    next(err);
  }
};

// PATCH /api/admin/bookings/:id/reject  (pending → rejected)
export const rejectBooking = async (req, res, next) => {
  try {
    const bookingBefore = await bookingService.getBookingById(req.params.id);
    const slotIds = bookingBefore?.slot_ids
      ? parseSlotIds(bookingBefore.slot_ids)
      : [];

    const result = await bookingService.rejectBooking(req.params.id);

    await invalidateBookingCaches();

    if (slotIds.length) {
      const slots = await bookingService.getSlotsByIds(slotIds);
      emitSlotsUpdated(slots);
    }

    emitBookingUpdated(result.id, result.displayId, result.status);
    await writeAudit({
      tableName: "bookings",
      recordId: result.id,
      action: "UPDATE",
      changedBy: req.session?.username ?? null,
      oldData: { status: bookingBefore?.status },
      newData: { status: result.status },
    });
    return R.ok(res, result, "Booking rejected.");
  } catch (err) {
    next(err);
  }
};

// PATCH /api/admin/bookings/:id/unreject  (rejected → pending)
export const unrejectBooking = async (req, res, next) => {
  try {
    const before = await bookingService.getBookingById(req.params.id);
    const result = await bookingService.unrejectBooking(req.params.id);

    await invalidateBookingCaches();

    const booking = await bookingService.getBookingById(req.params.id);
    if (booking?.slot_ids) {
      const slotIds = parseSlotIds(booking.slot_ids);
      if (slotIds.length) {
        const slots = await bookingService.getSlotsByIds(slotIds);
        emitSlotsUpdated(slots);
      }
    }

    emitBookingUpdated(result.id, result.displayId, result.status);
    await writeAudit({
      tableName: "bookings",
      recordId: result.id,
      action: "UPDATE",
      changedBy: req.session?.username ?? null,
      oldData: { status: before?.status },
      newData: { status: result.status },
    });
    return R.ok(res, result, "Booking restored to pending.");
  } catch (err) {
    next(err);
  }
};

// PATCH /api/admin/bookings/:id/unconfirm  (confirmed → pending)
export const unconfirmBooking = async (req, res, next) => {
  try {
    const before = await bookingService.getBookingById(req.params.id);
    const result = await bookingService.unconfirmBooking(req.params.id);

    await invalidateBookingCaches();

    const booking = await bookingService.getBookingById(req.params.id);
    if (booking?.slot_ids) {
      const slotIds = parseSlotIds(booking.slot_ids);
      if (slotIds.length) {
        const slots = await bookingService.getSlotsByIds(slotIds);
        emitSlotsUpdated(slots);
      }
    }

    emitBookingUpdated(result.id, result.displayId, result.status);
    await writeAudit({
      tableName: "bookings",
      recordId: result.id,
      action: "UPDATE",
      changedBy: req.session?.username ?? null,
      oldData: { status: before?.status },
      newData: { status: result.status },
    });
    return R.ok(res, result, "Booking moved back to pending.");
  } catch (err) {
    next(err);
  }
};

// PATCH /api/admin/bookings/:id/complete  (confirmed → completed)
export const completeBooking = async (req, res, next) => {
  try {
    const before = await bookingService.getBookingById(req.params.id);
    const result = await bookingService.completeBooking(req.params.id);

    await invalidateBookingCaches();

    emitBookingUpdated(result.id, result.displayId, result.status);
    await writeAudit({
      tableName: "bookings",
      recordId: result.id,
      action: "UPDATE",
      changedBy: req.session?.username ?? null,
      oldData: { status: before?.status },
      newData: { status: result.status },
    });
    return R.ok(res, result, "Booking marked as completed.");
  } catch (err) {
    next(err);
  }
};
  const { status, sport_type, search, page, limit, date } = req.query;
const { bookings, pagination } = await bookingService.listBookings({
  status, sport_type, search, page, limit, date,
});
    return R.paginated(res, bookings, pagination, "Bookings fetched.");
  } catch (err) {
    next(err);
  }
};

// GET /api/admin/bookings/:id
export const getBooking = async (req, res, next) => {
  try {
    const booking = await bookingService.getBookingById(req.params.id);
    if (!booking) return R.notFound(res, "Booking not found.");
    return R.ok(res, booking);
  } catch (err) {
    next(err);
  }
};

// PATCH /api/admin/bookings/:id/approve  (pending → confirmed)
export const approveBooking = async (req, res, next) => {
  try {
    const before = await bookingService.getBookingById(req.params.id);
    const result = await bookingService.approveBooking(req.params.id, req.body.court_id);

    // FIX: Invalidate cache BEFORE emitting socket events.
    await invalidateBookingCaches();

    const booking = await bookingService.getBookingById(req.params.id);
    if (booking?.slot_ids) {
      // FIX: filter NaN before DB query
      const slotIds = parseSlotIds(booking.slot_ids);
      if (slotIds.length) {
        const slots = await bookingService.getSlotsByIds(slotIds);
        emitSlotsUpdated(slots);
      }
    }

    emitBookingUpdated(result.id, result.displayId, result.status);
    await writeAudit({
      tableName: "bookings",
      recordId: result.id,
      action: "UPDATE",
      changedBy: req.session?.username ?? null,
      oldData: { status: before?.status },
      newData: { status: result.status },
    });
    return R.ok(res, result, "Booking confirmed.");
  } catch (err) {
    next(err);
  }
};

// PATCH /api/admin/bookings/:id/reject  (pending → rejected)
export const rejectBooking = async (req, res, next) => {
  try {
    // Fetch slot IDs before mutation so we can emit after
    const bookingBefore = await bookingService.getBookingById(req.params.id);
    const slotIds = bookingBefore?.slot_ids ? parseSlotIds(bookingBefore.slot_ids) : [];

    const result = await bookingService.rejectBooking(req.params.id);

    // FIX: Invalidate cache BEFORE emitting socket events.
    await invalidateBookingCaches();

    if (slotIds.length) {
      const slots = await bookingService.getSlotsByIds(slotIds);
      emitSlotsUpdated(slots);
    }

    emitBookingUpdated(result.id, result.displayId, result.status);
    await writeAudit({
      tableName: "bookings",
      recordId: result.id,
      action: "UPDATE",
      changedBy: req.session?.username ?? null,
      oldData: { status: bookingBefore?.status },
      newData: { status: result.status },
    });
    return R.ok(res, result, "Booking rejected.");
  } catch (err) {
    next(err);
  }
};

// PATCH /api/admin/bookings/:id/unreject  (rejected → pending)
export const unrejectBooking = async (req, res, next) => {
  try {
    const before = await bookingService.getBookingById(req.params.id);
    const result = await bookingService.unrejectBooking(req.params.id);

    // FIX: Invalidate cache BEFORE emitting socket events.
    await invalidateBookingCaches();

    const booking = await bookingService.getBookingById(req.params.id);
    if (booking?.slot_ids) {
      const slotIds = parseSlotIds(booking.slot_ids);
      if (slotIds.length) {
        const slots = await bookingService.getSlotsByIds(slotIds);
        emitSlotsUpdated(slots);
      }
    }

    emitBookingUpdated(result.id, result.displayId, result.status);
    await writeAudit({
      tableName: "bookings",
      recordId: result.id,
      action: "UPDATE",
      changedBy: req.session?.username ?? null,
      oldData: { status: before?.status },
      newData: { status: result.status },
    });
    return R.ok(res, result, "Booking restored to pending.");
  } catch (err) {
    next(err);
  }
};

// PATCH /api/admin/bookings/:id/unconfirm  (confirmed → pending)
export const unconfirmBooking = async (req, res, next) => {
  try {
    const before = await bookingService.getBookingById(req.params.id);
    const result = await bookingService.unconfirmBooking(req.params.id);

    // FIX: Invalidate cache BEFORE emitting socket events.
    await invalidateBookingCaches();

    const booking = await bookingService.getBookingById(req.params.id);
    if (booking?.slot_ids) {
      const slotIds = parseSlotIds(booking.slot_ids);
      if (slotIds.length) {
        const slots = await bookingService.getSlotsByIds(slotIds);
        emitSlotsUpdated(slots);
      }
    }

    emitBookingUpdated(result.id, result.displayId, result.status);
    await writeAudit({
      tableName: "bookings",
      recordId: result.id,
      action: "UPDATE",
      changedBy: req.session?.username ?? null,
      oldData: { status: before?.status },
      newData: { status: result.status },
    });
    return R.ok(res, result, "Booking moved back to pending.");
  } catch (err) {
    next(err);
  }
};

// PATCH /api/admin/bookings/:id/complete  (confirmed → completed)
export const completeBooking = async (req, res, next) => {
  try {
    const before = await bookingService.getBookingById(req.params.id);
    const result = await bookingService.completeBooking(req.params.id);

    // FIX: Invalidate cache BEFORE emitting socket events.
    await invalidateBookingCaches();

    emitBookingUpdated(result.id, result.displayId, result.status);
    await writeAudit({
      tableName: "bookings",
      recordId: result.id,
      action: "UPDATE",
      changedBy: req.session?.username ?? null,
      oldData: { status: before?.status },
      newData: { status: result.status },
    });
    return R.ok(res, result, "Booking marked as completed.");
  } catch (err) {
    next(err);
  }
};