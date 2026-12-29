// src/services/slotService.js
import pool from "../config/database.js";
import { paginate } from "../utils/pagination.js";
import { nstTimeStr } from "../utils/nst.js";
import { toDisplayId } from "../utils/displayId.js";
import { ensureInstances, todayStr, tomorrowStr, dayAfterStr } from "./slotTemplateService.js";

const error = (msg, code = 400) => {
  const e = new Error(msg);
  e.statusCode = code;
  e.isOperational = true;
  return e;
};

const toInt = (v, def) => {
  const n = Math.trunc(Number(v));
  return Number.isFinite(n) && n > 0 ? n : def;
};

const safeId = (id) => {
  const n = toInt(id, null);
  if (!n) throw error("Invalid ID.");
  return n;
};

const currentTimeStr = () => nstTimeStr();

// ── Public: today + tomorrow + day-after slots ─────────────────

export const getPublicSlots = async (rawCourtId) => {
  const today   = todayStr();
  const tomorrow = tomorrowStr();
  const dayAfter = dayAfterStr();
  const requestedCourtId = rawCourtId ? safeId(rawCourtId) : null;

  const courtQuery = requestedCourtId
    ? pool.execute(
        "SELECT id FROM courts WHERE id = ? AND status = 'active' AND deleted_at IS NULL",
        [requestedCourtId],
      )
    : pool.execute(
        "SELECT id FROM courts WHERE status = 'active' AND deleted_at IS NULL ORDER BY id LIMIT 1",
      );
  const [[court]] = await courtQuery;
  if (!court) {
    if (requestedCourtId) throw error("The selected court is not available.", 404);
    return { today: [], tomorrow: [], day_after: [] };
  }

  await Promise.all([
    ensureInstances(today,    court.id),
    ensureInstances(tomorrow, court.id),
    ensureInstances(dayAfter, court.id),
  ]);

  const [rows] = await pool.execute(
    `SELECT ts.id, ts.date, ts.start_time, ts.end_time, ts.status,
            ts.template_id, c.hourly_rate
     FROM   time_slots ts
     JOIN   courts c ON ts.court_id = c.id
     WHERE  ts.court_id = ?
       AND  ts.date IN (?, ?, ?)
       AND  ts.status NOT IN ('blocked', 'inactive')
     ORDER  BY ts.date ASC, ts.start_time ASC`,
    [court.id, today, tomorrow, dayAfter],
  );

  const norm = (d) =>
    d instanceof Date ? d.toISOString().slice(0, 10) : String(d).slice(0, 10);

  const nowTime = currentTimeStr();

  const todaySlots = rows
    .filter((r) => norm(r.date) === today)
    .filter((r) => {
      const slotStart = String(r.start_time).slice(0, 5);
      // Only hide past available slots — pending/booked slots still show
      // so users know the slot is taken rather than seeing a confusing gap.
      if (r.status === "available") return slotStart > nowTime;
      return true;
    });

  return {
    today:     todaySlots,
    tomorrow:  rows.filter((r) => norm(r.date) === tomorrow),
    day_after: rows.filter((r) => norm(r.date) === dayAfter),
  };
};

// ── Admin: paginated slot instance list ───────────────────────

export const listAllSlots = async ({ page, limit, date, status, court_id }) => {
  const conditions = [], params = [];

  if (date)     { conditions.push("ts.date = ?");      params.push(date); }
  if (status)   { conditions.push("ts.status = ?");    params.push(status); }
  if (court_id) { conditions.push("ts.court_id = ?");  params.push(safeId(court_id)); }

  const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";

  const [[{ total }]] = await pool.query(
    `SELECT COUNT(*) AS total FROM time_slots ts JOIN courts c ON ts.court_id = c.id ${where}`,
    params,
  );

  const { safeLimit, offset, meta } = paginate(
    toInt(page, 1), toInt(limit, 20), Number(total),
  );

  const [slots] = await pool.query(
    `SELECT ts.id, ts.court_id, ts.template_id, ts.date,
            ts.start_time, ts.end_time, ts.status, ts.created_at,
            c.court_name, c.hourly_rate
     FROM   time_slots ts
     JOIN   courts c ON ts.court_id = c.id
     ${where}
     ORDER  BY ts.date DESC, ts.start_time ASC
     LIMIT  ${safeLimit} OFFSET ${offset}`,
    params,
  );

  return { slots, pagination: meta };
};

// ── Admin: delete a single slot instance ──────────────────────

export const deleteSlot = async (rawId) => {
  const id = safeId(rawId);

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    // Hard block: confirmed bookings cannot be deleted
    const [[confirmedBooking]] = await conn.execute(
      `SELECT b.id FROM bookings b
       JOIN booking_slots bs ON bs.booking_id = b.id
       WHERE bs.slot_id = ? AND b.status = 'confirmed' LIMIT 1`,
      [id],
    );
    if (confirmedBooking) {
      await conn.rollback();
      throw error("Cannot delete a slot that has a confirmed booking.", 409);
    }

    // Auto-reject any pending bookings tied to this slot
    const [pendingBookings] = await conn.execute(
      `SELECT b.id FROM bookings b
       JOIN booking_slots bs ON bs.booking_id = b.id
       WHERE bs.slot_id = ? AND b.status = 'pending'`,
      [id],
    );

    if (pendingBookings.length > 0) {
      const bookingIds = pendingBookings.map((r) => r.id);
      const ph = bookingIds.map(() => "?").join(",");

      await conn.execute(
        `UPDATE bookings SET status = 'rejected' WHERE id IN (${ph})`,
        bookingIds,
      );

      await conn.execute(
        `UPDATE time_slots ts
         JOIN booking_slots bs ON bs.slot_id = ts.id
         WHERE bs.booking_id IN (${ph}) AND ts.id != ? AND ts.status = 'pending'
         SET ts.status = 'available', ts.locked_until = NULL`,
        [...bookingIds, id],
      );
    }

    // Remove booking_slots rows referencing this slot
    await conn.execute(`DELETE FROM booking_slots WHERE slot_id = ?`, [id]);

    // Delete the slot itself
    const [result] = await conn.execute("DELETE FROM time_slots WHERE id = ?", [id]);
    if (result.affectedRows === 0) {
      await conn.rollback();
      throw error("Slot not found.", 404);
    }

    await conn.commit();
    return {
      id,
      deleted: true,
      rejectedBookingCount: pendingBookings.length,
      rejectedBookings: pendingBookings.length,
      rejectedBookingDetails: pendingBookings.map((booking) => ({
        id: booking.id,
        displayId: toDisplayId(booking.id),
      })),
    };
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
};