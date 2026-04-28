// src/services/bookingService.js
import pool from "../config/database.js";
import { paginate } from "../utils/pagination.js";

const DISPLAY_OFFSET = 1039; // BK-1040 is id=1

const toDisplayId = (id) => `BK-${String(id + DISPLAY_OFFSET).padStart(4, "0")}`;

const bookingRow = (b) => ({
  ...b,
  display_id: toDisplayId(b.id),
});

// ── Public ────────────────────────────────────────────────────────────────────

export const createBooking = async ({
  name, phone, email, sport_type,
  requested_date, requested_time, duration, notes,
}) => {
  const [result] = await pool.execute(
    `INSERT INTO bookings
       (name, phone, email, sport_type, requested_date, requested_time, duration, notes, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending')`,
    [
      name.trim(),
      phone.trim(),
      email.trim().toLowerCase(),
      sport_type,
      requested_date,
      requested_time,
      duration,
      notes?.trim() || null,
    ]
  );
  return { bookingId: result.insertId, displayId: toDisplayId(result.insertId) };
};

// ── Admin: list with filters + pagination + search ────────────────────────────

export const listBookings = async ({ status, sport_type, search, page, limit }) => {
  const conditions = [];
  const params     = [];

  if (status) {
    conditions.push("b.status = ?");
    params.push(status);
  }
  if (sport_type) {
    conditions.push("b.sport_type = ?");
    params.push(sport_type);
  }
  if (search) {
    conditions.push("(b.name LIKE ? OR b.email LIKE ? OR b.phone LIKE ?)");
    const like = `%${search}%`;
    params.push(like, like, like);
  }

  const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";

  // Total count
  const [[{ total }]] = await pool.execute(
    `SELECT COUNT(*) AS total FROM bookings b ${where}`,
    params
  );

  const { safePage, safeLimit, offset, meta } = paginate(page, limit, total);

  const [rows] = await pool.execute(
    `SELECT
       b.id,
       CONCAT('BK-', LPAD(b.id + ${DISPLAY_OFFSET}, 4, '0')) AS display_id,
       b.name, b.email, b.phone,
       b.sport_type, b.court_id, b.slot_id,
       b.requested_date, b.requested_time, b.duration,
       b.status, b.notes, b.created_at, b.updated_at,
       c.court_name, c.hourly_rate
     FROM bookings b
     LEFT JOIN courts c ON b.court_id = c.id
     ${where}
     ORDER BY b.created_at DESC
     LIMIT ? OFFSET ?`,
    [...params, safeLimit, offset]
  );

  return { bookings: rows, pagination: meta };
};

// ── Admin: approve (transaction-safe) ────────────────────────────────────────

export const approveBooking = async (id, court_id) => {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [[booking]] = await conn.execute(
      "SELECT id, status, slot_id FROM bookings WHERE id = ? FOR UPDATE",
      [id]
    );
    if (!booking) {
      await conn.rollback();
      const err = new Error("Booking not found."); err.statusCode = 404; err.isOperational = true; throw err;
    }
    if (booking.status !== "pending") {
      await conn.rollback();
      const err = new Error(`Booking is already ${booking.status}.`); err.statusCode = 400; err.isOperational = true; throw err;
    }

    // If a slot is linked, mark it booked atomically
    if (booking.slot_id) {
      const [[slot]] = await conn.execute(
        "SELECT id, status FROM time_slots WHERE id = ? FOR UPDATE",
        [booking.slot_id]
      );
      if (!slot) {
        await conn.rollback();
        const err = new Error("Assigned slot not found."); err.statusCode = 404; err.isOperational = true; throw err;
      }
      if (slot.status !== "available") {
        await conn.rollback();
        const err = new Error("Slot is already booked."); err.statusCode = 400; err.isOperational = true; throw err;
      }
      await conn.execute(
        "UPDATE time_slots SET status = 'booked' WHERE id = ?",
        [booking.slot_id]
      );
    }

    await conn.execute(
      "UPDATE bookings SET status = 'confirmed', court_id = ? WHERE id = ?",
      [court_id, id]
    );
    await conn.commit();
    return { id: Number(id), displayId: toDisplayId(Number(id)), status: "confirmed" };
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
};

// ── Admin: reject ─────────────────────────────────────────────────────────────

export const rejectBooking = async (id) => {
  const [result] = await pool.execute(
    "UPDATE bookings SET status = 'rejected' WHERE id = ? AND status = 'pending'",
    [id]
  );
  if (result.affectedRows === 0) {
    const err = new Error("Booking not found or not in pending state.");
    err.statusCode = 400; err.isOperational = true; throw err;
  }
  return { id: Number(id), displayId: toDisplayId(Number(id)), status: "rejected" };
};

// ── Admin: complete ───────────────────────────────────────────────────────────

export const completeBooking = async (id) => {
  const [result] = await pool.execute(
    "UPDATE bookings SET status = 'completed' WHERE id = ? AND status = 'confirmed'",
    [id]
  );
  if (result.affectedRows === 0) {
    const err = new Error("Booking not found or not in confirmed state.");
    err.statusCode = 400; err.isOperational = true; throw err;
  }
  return { id: Number(id), displayId: toDisplayId(Number(id)), status: "completed" };
};

// ── Admin: get single booking ─────────────────────────────────────────────────

export const getBookingById = async (id) => {
  const [[booking]] = await pool.execute(
    `SELECT
       b.*,
       CONCAT('BK-', LPAD(b.id + ${DISPLAY_OFFSET}, 4, '0')) AS display_id,
       c.court_name, c.hourly_rate
     FROM bookings b
     LEFT JOIN courts c ON b.court_id = c.id
     WHERE b.id = ?`,
    [id]
  );
  return booking || null;
};
