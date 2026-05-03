// src/services/bookingService.js
import pool from "../config/database.js";
import { paginate } from "../utils/pagination.js";
import { differenceInDays, parseISO } from "date-fns";
import { ensureInstances, todayStr } from "./slotTemplateService.js";

const OFFSET = 1039;
const toDisplayId = (id) => `BK-${String(id + OFFSET).padStart(4, "0")}`;

const toInt = (v, def) => {
  const n = Math.trunc(Number(v));
  return Number.isFinite(n) && n > 0 ? n : def;
};

const appError = (msg, code = 400) =>
  Object.assign(new Error(msg), { statusCode: code, isOperational: true });

// ── Time helpers ───────────────────────────────────────────────
// All comparisons use server time (Node.js process time).
// If your server runs UTC and your business is in NPT (+05:45),
// set TZ=Asia/Kathmandu in your .env / process environment so
// new Date() always reflects local time.

/**
 * Returns true if the given slot (date + HH:MM start_time) is
 * already in the past relative to the current server time.
 *
 * @param {string} dateStr      "YYYY-MM-DD"
 * @param {string} startTimeStr "HH:MM" or "HH:MM:SS"
 */
const isSlotInPast = (dateStr, startTimeStr) => {
  const now = new Date();

  // Parse slot start into a real Date
  const [h, m] = startTimeStr.split(":").map(Number);
  const slotStart = new Date(dateStr); // midnight on that date
  slotStart.setHours(h, m, 0, 0);

  return slotStart <= now;            // slot start must be STRICTLY in the future
};

/**
 * Returns "HH:MM" of the current server time.
 * Used to filter past slots out of the public availability list.
 */
export const currentTimeStr = () => {
  const now = new Date();
  return (
    String(now.getHours()).padStart(2, "0") +
    ":" +
    String(now.getMinutes()).padStart(2, "0")
  );
};

// ── Create booking ─────────────────────────────────────────────
export const createBooking = async (body) => {
  const {
    name, phone, email, sport_type,
    requested_date, requested_time, duration, notes,
  } = body;

  // ── 1. Date range check ──────────────────────────────────────
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const bookDate  = parseISO(requested_date);
  const daysAhead = differenceInDays(bookDate, today);

  if (daysAhead < 0) {
    throw appError("Cannot book a date in the past.", 400);
  }
  if (daysAhead > 2) {
    // Updated to match 3-day window (today=0, tomorrow=1, day-after=2)
    throw appError("Bookings are only accepted up to 3 days ahead.", 400);
  }

  // ── 2. Past-time check (today only) ─────────────────────────
  // If the booking is for today, the requested slot must not have started yet.
  if (daysAhead === 0 && isSlotInPast(requested_date, requested_time)) {
    throw appError(
      `The ${requested_time.slice(0, 5)} slot has already passed. Please choose a future time.`,
      400,
    );
  }

  // ── 3. Basic time format sanity ──────────────────────────────
  const timeRx = /^\d{2}:\d{2}(:\d{2})?$/;
  if (!timeRx.test(requested_time)) {
    throw appError("Invalid time format. Use HH:MM.", 400);
  }

  // ── 4. Get active court ──────────────────────────────────────
  const [[activeCourt]] = await pool.execute(
    "SELECT id FROM courts WHERE status = 'active' LIMIT 1",
  );
  if (!activeCourt) {
    throw appError("No active court available.", 503);
  }

  // ── 5. Ensure slot instances exist ───────────────────────────
  await ensureInstances(requested_date, activeCourt.id);

  // ── 6. Transaction: lock + book ──────────────────────────────
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    // Re-check inside transaction: slot must still be available AND not past
    const [allSlots] = await conn.execute(
      `SELECT ts.id, ts.start_time, ts.end_time, ts.status, ts.court_id
       FROM   time_slots ts
       JOIN   courts c ON ts.court_id = c.id
       WHERE  ts.date        = ?
         AND  ts.status      = 'available'
         AND  ts.start_time >= ?
         AND  c.status       = 'active'
       ORDER  BY ts.court_id, ts.start_time
       FOR UPDATE`,
      [requested_date, requested_time],
    );

    // Secondary past-time guard inside the transaction
    // (handles race condition: someone books last second)
    if (daysAhead === 0) {
      const nowTime = currentTimeStr();
      const filtered = allSlots.filter(
        (s) => String(s.start_time).slice(0, 5) >= nowTime,
      );
      // If the exact requested slot got filtered out, it has passed
      const requestedStillValid = filtered.some(
        (s) => String(s.start_time).slice(0, 5) === requested_time.slice(0, 5),
      );
      if (!requestedStillValid) {
        await conn.rollback();
        throw appError(
          `The ${requested_time.slice(0, 5)} slot has already passed or is no longer available.`,
          400,
        );
      }
      // Use filtered list going forward
      allSlots.length = 0;
      allSlots.push(...filtered);
    }

    const byCourtId = {};
    for (const s of allSlots) {
      if (!byCourtId[s.court_id]) byCourtId[s.court_id] = [];
      byCourtId[s.court_id].push(s);
    }

    let chosenSlots   = null;
    let chosenCourtId = null;

    for (const [courtId, slots] of Object.entries(byCourtId)) {
      const startIdx = slots.findIndex(
        (s) => String(s.start_time).slice(0, 5) === requested_time.slice(0, 5),
      );
      if (startIdx === -1) continue;
      if (slots.length - startIdx < Number(duration)) continue;

      const chain = slots.slice(startIdx, startIdx + Number(duration));
      let consecutive = true;
      for (let i = 1; i < chain.length; i++) {
        if (
          String(chain[i].start_time).slice(0, 5) !==
          String(chain[i - 1].end_time).slice(0, 5)
        ) {
          consecutive = false;
          break;
        }
      }
      if (consecutive) {
        chosenSlots   = chain;
        chosenCourtId = Number(courtId);
        break;
      }
    }

    if (!chosenSlots) {
      await conn.rollback();
      throw appError(
        `No ${duration} consecutive slot(s) available from ${requested_time.slice(0, 5)} on ${requested_date}.`,
        409,
      );
    }

    const slotIds = chosenSlots.map((s) => s.id);

    await conn.execute(
      `UPDATE time_slots SET status = 'pending'
       WHERE id IN (${slotIds.map(() => "?").join(",")})`,
      slotIds,
    );

    const [result] = await conn.execute(
      `INSERT INTO bookings
         (name, phone, email, sport_type, court_id, requested_date,
          requested_time, duration, notes, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending')`,
      [
        name.trim(),
        phone.trim(),
        email?.trim().toLowerCase() || null,
        sport_type,
        chosenCourtId,
        requested_date,
        requested_time,
        duration,
        notes?.trim() || null,
      ],
    );

    const bookingId = result.insertId;
    for (const sid of slotIds) {
      await conn.execute(
        "INSERT INTO booking_slots (booking_id, slot_id) VALUES (?, ?)",
        [bookingId, sid],
      );
    }

    await conn.commit();
    return { bookingId, displayId: toDisplayId(bookingId), slotIds };
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
};

// ── List bookings ──────────────────────────────────────────────
export const listBookings = async ({ status, sport_type, search, page, limit }) => {
  const cond = [], params = [];

  if (status && status !== "all") { cond.push("b.status = ?");    params.push(status); }
  if (sport_type)                 { cond.push("b.sport_type = ?"); params.push(sport_type); }
  if (search) {
    cond.push("(b.name LIKE ? OR b.email LIKE ? OR b.phone LIKE ?)");
    const l = `%${search}%`;
    params.push(l, l, l);
  }

  const where = cond.length ? `WHERE ${cond.join(" AND ")}` : "";
  const [[{ total }]] = await pool.query(
    `SELECT COUNT(*) AS total FROM bookings b ${where}`, params,
  );

  const OFFSET_CONST = 1039;
  const { safeLimit, offset, meta } = paginate(toInt(page, 1), toInt(limit, 10), Number(total));

  const [rows] = await pool.query(
    `SELECT
       b.id,
       CONCAT('BK-', LPAD(b.id + ${OFFSET_CONST}, 4, '0')) AS display_id,
       b.name, b.email, b.phone, b.sport_type, b.court_id,
       b.requested_date, b.requested_time, b.duration,
       b.status, b.notes, b.created_at, b.updated_at,
       c.court_name, c.hourly_rate,
       GROUP_CONCAT(bs.slot_id ORDER BY ts.start_time) AS slot_ids,
       MIN(ts.start_time) AS slot_start,
       MAX(ts.end_time)   AS slot_end
     FROM bookings b
     LEFT JOIN courts c         ON b.court_id = c.id
     LEFT JOIN booking_slots bs ON b.id = bs.booking_id
     LEFT JOIN time_slots ts    ON bs.slot_id = ts.id
     ${where}
     GROUP BY b.id
     ORDER BY b.created_at DESC
     LIMIT ${safeLimit} OFFSET ${offset}`,
    params,
  );

  return { bookings: rows, pagination: meta };
};

// ── Approve booking ────────────────────────────────────────────
export const approveBooking = async (id, court_id) => {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [[booking]] = await conn.execute(
      "SELECT id, status FROM bookings WHERE id = ? FOR UPDATE", [id],
    );
    if (!booking)
      throw appError("Booking not found.", 404);
    if (booking.status !== "pending")
      throw appError(`Booking is already ${booking.status}.`, 400);

    const [bsRows] = await conn.execute(
      "SELECT slot_id FROM booking_slots WHERE booking_id = ? FOR UPDATE", [id],
    );
    const slotIds = bsRows.map((r) => r.slot_id);

    if (slotIds.length > 0) {
      const [slots] = await conn.execute(
        `SELECT id, status FROM time_slots WHERE id IN (${slotIds.map(() => "?").join(",")}) FOR UPDATE`,
        slotIds,
      );
      const notPending = slots.filter((s) => s.status !== "pending");
      if (notPending.length > 0) {
        await conn.rollback();
        throw appError("One or more slots are no longer pending.", 409);
      }
      await conn.execute(
        `UPDATE time_slots SET status = 'booked' WHERE id IN (${slotIds.map(() => "?").join(",")})`,
        slotIds,
      );
    }

    await conn.execute(
      "UPDATE bookings SET status = 'confirmed', court_id = ? WHERE id = ?",
      [court_id, id],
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

// ── Reject booking ─────────────────────────────────────────────
export const rejectBooking = async (id) => {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [[booking]] = await conn.execute(
      "SELECT id, status FROM bookings WHERE id = ? FOR UPDATE", [id],
    );
    if (!booking)
      throw appError("Booking not found.", 404);
    if (booking.status !== "pending")
      throw appError(`Cannot reject a ${booking.status} booking.`, 400);

    const [bsRows] = await conn.execute(
      "SELECT slot_id FROM booking_slots WHERE booking_id = ? FOR UPDATE", [id],
    );
    const slotIds = bsRows.map((r) => r.slot_id);
    if (slotIds.length > 0) {
      await conn.execute(
        `UPDATE time_slots SET status = 'available'
         WHERE id IN (${slotIds.map(() => "?").join(",")}) AND status = 'pending'`,
        slotIds,
      );
    }
    await conn.execute("UPDATE bookings SET status = 'rejected' WHERE id = ?", [id]);
    await conn.commit();
    return { id: Number(id), displayId: toDisplayId(Number(id)), status: "rejected" };
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
};

// ── Complete booking ───────────────────────────────────────────
export const completeBooking = async (id) => {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [[booking]] = await conn.execute(
      "SELECT id, status FROM bookings WHERE id = ? FOR UPDATE", [id],
    );
    if (!booking) {
      await conn.rollback();
      throw appError("Booking not found.", 404);
    }
    if (booking.status !== "confirmed") {
      await conn.rollback();
      throw appError(
        `Booking must be confirmed to complete. Current: ${booking.status}.`, 400,
      );
    }
    await conn.execute("UPDATE bookings SET status = 'completed' WHERE id = ?", [id]);
    await conn.commit();
    return { id: Number(id), displayId: toDisplayId(Number(id)), status: "completed" };
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
};

// ── Get single booking ─────────────────────────────────────────
export const getBookingById = async (id) => {
  const OFFSET_CONST = 1039;
  const [[row]] = await pool.execute(
    `SELECT b.*,
       CONCAT('BK-', LPAD(b.id + ${OFFSET_CONST}, 4, '0')) AS display_id,
       c.court_name, c.hourly_rate,
       GROUP_CONCAT(bs.slot_id ORDER BY ts.start_time) AS slot_ids
     FROM bookings b
     LEFT JOIN courts c         ON b.court_id = c.id
     LEFT JOIN booking_slots bs ON b.id = bs.booking_id
     LEFT JOIN time_slots ts    ON bs.slot_id = ts.id
     WHERE b.id = ?
     GROUP BY b.id`,
    [id],
  );
  return row || null;
};