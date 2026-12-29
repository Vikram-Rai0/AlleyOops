// src/controllers/bookingController.js
import * as bookingService from "../services/bookingService.js";
import * as R from "../utils/response.js";
import {
  emitSlotsUpdated,
  emitSlotsRefresh,
  emitBookingNew,
  emitBookingUpdated,
  emitNotification,
} from "../utils/socketEmitter.js";
import { createNotification } from "../services/notificationService.js";
import { writeAudit } from "../services/auditService.js";
import { invalidateBookingCaches } from "../utils/cache.js";
import logger from "../utils/logger.js";

// ── Helpers ───────────────────────────────────────────────────

const parseSlotIds = (slotIds) =>
  String(slotIds ?? "")
    .split(",")
    .map(Number)
    .filter((n) => Number.isInteger(n) && n > 0);

const formatDate = (d) => (d ? String(d).slice(0, 10) : "");

const formatTime12h = (hhmm) => {
  const [h, m] = String(hhmm).split(":").map(Number);
  const period = h >= 12 ? "PM" : "AM";
  const hour = h % 12 || 12;
  return `${hour}:${String(m).padStart(2, "0")} ${period}`;
};

const addHours = (hhmm, hours) => {
  const [h, m] = String(hhmm).split(":").map(Number);
  const totalMin = h * 60 + m + hours * 60;
  const endH = Math.floor(totalMin / 60) % 24;
  const endM = totalMin % 60;
  return `${String(endH).padStart(2, "0")}:${String(endM).padStart(2, "0")}`;
};

const buildBookingNotification = (booking, result) => {
  const sportLabel =
    booking?.sport_type === "basketball" ? "🏀 Basketball" : "🏓 Pickleball";
  const dateLabel = formatDate(booking?.requested_date);
  const duration = booking?.duration ?? 1;
  const rawStart = String(booking?.requested_time ?? "00:00").slice(0, 5);
  const rawEnd = addHours(rawStart, duration);
  const startLabel = formatTime12h(rawStart);
  const endLabel = formatTime12h(rawEnd);

  return {
    type: "booking_new",
    title: `New booking from ${booking?.name ?? "a customer"}`,
    message: `${sportLabel} · ${dateLabel} · ${startLabel} – ${endLabel}`,
    metadata: {
      bookingId: result.bookingId,
      displayId: result.displayId,
      name: booking?.name,
      phone: booking?.phone,
      sport_type: booking?.sport_type,
      requested_date: dateLabel,
      requested_time: rawStart,
      duration,
    },
  };
};

// ── Public ────────────────────────────────────────────────────

// GET /api/bookings/:id/status
// Customers use this after checkout to receive only the public status fields.
export const getPublicBookingStatus = async (req, res, next) => {
  try {
    const booking = await bookingService.getBookingById(req.params.id);
    if (!booking) {
      return R.notFound(res, "Booking not found.");
    }
    return R.ok(
      res,
      {
        id: booking.id,
        displayId: booking.display_id,
        status: booking.status,
        paymentStatus: booking.payment_status,
      },
      "Booking status fetched.",
    );
  } catch (err) {
    next(err);
  }
};

// POST /api/bookings
export const createBooking = async (req, res, next) => {
  try {
    const result = await bookingService.createBooking(
      req.body,
      req.user?.id ?? null,
    );

    await invalidateBookingCaches();

    if (result.slotIds?.length) {
      const slots = await bookingService.getSlotsByIds(result.slotIds);
      emitSlotsUpdated(slots);
    }
    emitSlotsRefresh();

    const booking = await bookingService.getBookingById(result.bookingId);
    if (booking) emitBookingNew(booking);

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
      newData: {
        status: "pending",
        bookingId: result.bookingId,
        paymentMethod: result.paymentMethod,
        paymentStatus: result.paymentStatus,
        totalAmount: result.totalAmount,
      },
    });

    return R.created(
      res,
      result,
      result.paymentMethod === "esewa"
        ? "Continue to eSewa to complete your payment."
        : "Booking submitted. We'll confirm within 24 hours.",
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

// PATCH /api/admin/bookings/:id/mark-paid
export const markCashPaymentPaid = async (req, res, next) => {
  try {
    const before = await bookingService.getBookingById(req.params.id);
    const result = await bookingService.markCashPaymentPaid(req.params.id);

    await invalidateBookingCaches();
    emitBookingUpdated(
      result.id,
      result.displayId,
      result.status,
      result.paymentStatus,
    );
    await writeAudit({
      tableName: "bookings",
      recordId: result.id,
      action: "UPDATE",
      changedBy: req.session?.username ?? null,
      oldData: { payment_status: before?.payment_status },
      newData: { payment_status: result.paymentStatus },
    });
    return R.ok(res, result, "Cash payment marked as paid.");
  } catch (err) {
    next(err);
  }
};