// src/controllers/bookingController.js
import * as bookingService from "../services/bookingService.js";
import * as R from "../utils/response.js";

// ── Public ────────────────────────────────────────────────────────────────────

// POST /api/bookings
export const createBooking = async (req, res, next) => {
  try {
    const result = await bookingService.createBooking(req.body);
    return R.created(
      res,
      result,
      "Booking submitted. We'll confirm within 24 hours.",
    );
  } catch (err) {
    next(err);
  }
};

// ── Admin ─────────────────────────────────────────────────────────────────────

// GET /api/admin/bookings?status=pending&sport_type=basketball&search=Vikram&page=1&limit=10
export const getAllBookings = async (req, res, next) => {
  try {
    const { status, sport_type, search, page, limit } = req.query;
    const { bookings, pagination } = await bookingService.listBookings({
      status,
      sport_type,
      search,
      page,
      limit,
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

// PATCH /api/admin/bookings/:id/approve
export const approveBooking = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { court_id } = req.body;
    const result = await bookingService.approveBooking(id, court_id);
    return R.ok(res, result, "Booking confirmed.");
  } catch (err) {
    next(err);
  }
};

// PATCH /api/admin/bookings/:id/reject
export const rejectBooking = async (req, res, next) => {
  try {
    const result = await bookingService.rejectBooking(req.params.id);
    return R.ok(res, result, "Booking rejected.");
  } catch (err) {
    next(err);
  }
};

// PATCH /api/admin/bookings/:id/complete
export const completeBooking = async (req, res, next) => {
  try {
    const result = await bookingService.completeBooking(req.params.id);
    return R.ok(res, result, "Booking marked as completed.");
  } catch (err) {
    next(err);
  }
};
