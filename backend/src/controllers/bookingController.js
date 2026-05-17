// src/controllers/bookingController.js
import * as bookingService from "../services/bookingService.js";
import * as R from "../utils/response.js";
import {
  emitSlotsUpdated,
  emitBookingNew,
  emitBookingUpdated,
  emitNotification,          // ← new
} from "../utils/socketEmitter.js";
import { createNotification } from "../services/notificationService.js";  // ← new
import pool from "../config/database.js";

// ── Helpers ────────────────────────────────────────────────────

/**
 * Build the notification payload for a new booking.
 * Keeps controller code readable — all the label/message strings live here.
 */
const buildBookingNotification = (booking, result) => {
  const sportLabel =
    booking?.sport_type === "basketball" ? "🏀 Basketball" : "🏓 Pickleball";

  const timeLabel = booking?.requested_time
    ? String(booking.requested_time).slice(0, 5)
    : "—";

  return {
    type:    "booking_new",
    title:   `New booking from ${booking?.name ?? "a customer"}`,
    message: `${sportLabel} · ${booking?.requested_date ?? ""} at ${timeLabel} · ${booking?.duration ?? 1}h`,
    metadata: {
      bookingId:      result.bookingId,
      displayId:      result.displayId,
      name:           booking?.name,
      phone:          booking?.phone,
      sport_type:     booking?.sport_type,
      requested_date: booking?.requested_date,
      requested_time: timeLabel,
      duration:       booking?.duration,
    },
  };
};

// ── Public ─────────────────────────────────────────────────────

// POST /api/bookings
export const createBooking = async (req, res, next) => {
  try {
    const result = await bookingService.createBooking(req.body);

    // Broadcast newly-locked slots to all visitors
    if (result.slotIds?.length) {
      const ph = result.slotIds.map(() => "?").join(",");
      const [slots] = await pool.execute(
        `SELECT id, date, start_time, end_time, status FROM time_slots WHERE id IN (${ph})`,
        result.slotIds,
      );
      emitSlotsUpdated(slots);
    }

    // Push new booking to admin feed (existing behaviour — unchanged)
    const booking = await bookingService.getBookingById(result.bookingId);
    if (booking) emitBookingNew(booking);

    // ── NEW: persist + real-time push notification to admins ──
    try {
      const notifPayload = buildBookingNotification(booking ?? req.body, result);
      const saved        = await createNotification(notifPayload);

      // Push to every connected admin socket so their bell updates instantly
      emitNotification({ ...saved });
    } catch (notifErr) {
      // Notification failure must NEVER break the booking response
      console.error("[notification] failed to create:", notifErr.message);
    }

    return R.created(res, result, "Booking submitted. We'll confirm within 24 hours.");
  } catch (err) {
    next(err);
  }
};

// ── Admin ──────────────────────────────────────────────────────

// GET /api/admin/bookings
export const getAllBookings = async (req, res, next) => {
  try {
    const { status, sport_type, search, page, limit } = req.query;
    const { bookings, pagination } = await bookingService.listBookings({
      status, sport_type, search, page, limit,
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
    const result = await bookingService.approveBooking(req.params.id, req.body.court_id);

    const booking = await bookingService.getBookingById(req.params.id);
    if (booking?.slot_ids) {
      const slotIds = String(booking.slot_ids).split(",").map(Number);
      const ph = slotIds.map(() => "?").join(",");
      const [slots] = await pool.execute(
        `SELECT id, date, start_time, end_time, status FROM time_slots WHERE id IN (${ph})`,
        slotIds,
      );
      emitSlotsUpdated(slots);
    }

    emitBookingUpdated(result.id, result.displayId, result.status);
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
      ? String(bookingBefore.slot_ids).split(",").map(Number)
      : [];

    const result = await bookingService.rejectBooking(req.params.id);

    if (slotIds.length) {
      const ph = slotIds.map(() => "?").join(",");
      const [slots] = await pool.execute(
        `SELECT id, date, start_time, end_time, status FROM time_slots WHERE id IN (${ph})`,
        slotIds,
      );
      emitSlotsUpdated(slots);
    }

    emitBookingUpdated(result.id, result.displayId, result.status);
    return R.ok(res, result, "Booking rejected.");
  } catch (err) {
    next(err);
  }
};

// PATCH /api/admin/bookings/:id/unreject  (rejected → pending)
export const unrejectBooking = async (req, res, next) => {
  try {
    const result = await bookingService.unrejectBooking(req.params.id);

    const booking = await bookingService.getBookingById(req.params.id);
    if (booking?.slot_ids) {
      const slotIds = String(booking.slot_ids).split(",").map(Number);
      const ph = slotIds.map(() => "?").join(",");
      const [slots] = await pool.execute(
        `SELECT id, date, start_time, end_time, status FROM time_slots WHERE id IN (${ph})`,
        slotIds,
      );
      emitSlotsUpdated(slots);
    }

    emitBookingUpdated(result.id, result.displayId, result.status);
    return R.ok(res, result, "Booking restored to pending.");
  } catch (err) {
    next(err);
  }
};

// PATCH /api/admin/bookings/:id/unconfirm  (confirmed → pending)
export const unconfirmBooking = async (req, res, next) => {
  try {
    const result = await bookingService.unconfirmBooking(req.params.id);

    const booking = await bookingService.getBookingById(req.params.id);
    if (booking?.slot_ids) {
      const slotIds = String(booking.slot_ids).split(",").map(Number);
      const ph = slotIds.map(() => "?").join(",");
      const [slots] = await pool.execute(
        `SELECT id, date, start_time, end_time, status FROM time_slots WHERE id IN (${ph})`,
        slotIds,
      );
      emitSlotsUpdated(slots);
    }

    emitBookingUpdated(result.id, result.displayId, result.status);
    return R.ok(res, result, "Booking moved back to pending.");
  } catch (err) {
    next(err);
  }
};

// PATCH /api/admin/bookings/:id/complete  (confirmed → completed, manual)
export const completeBooking = async (req, res, next) => {
  try {
    const result = await bookingService.completeBooking(req.params.id);
    emitBookingUpdated(result.id, result.displayId, result.status);
    return R.ok(res, result, "Booking marked as completed.");
  } catch (err) {
    next(err);
  }
};