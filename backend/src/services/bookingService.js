import pool from "../config/database.js";
import { paginate } from "../utils/pagination.js";
import { differenceInDays, parseISO } from "date-fns";
import { ensureInstances } from "./slotTemplateService.js";

const OFFSET = 1039;
const toDisplayId = (id) => `BK-${String(id + OFFSET).padStart(4, "0")}`;

const toInt = (v, def) => {
  const n = Math.trunc(Number(v));
  return Number.isFinite(n) && n > 0 ? n : def;
};

const appError = (msg, code = 400) =>
  Object.assign(new Error(msg), { statusCode: code, isOperational: true });

// ── Time helpers ───────────────────────────────────────────────
const isSlotInPast = (dateStr, startTimeStr) => {
  const now = new Date();
  const [h, m] = startTimeStr.split(":").map(Number);
  const slotStart = new Date(dateStr);
  slotStart.setHours(h, m, 0, 0);
  return slotStart <= now;
};

export const currentTimeStr = () => {
  const now = new Date();
  return (
    String(now.getHours()).padStart(2, "0") +
    ":" +
    String(now.getMinutes()).padStart(2, "0")
  );
};

// ── Slot release helper (shared by reject / unconfirm) ────────
// Sets all slots for a booking to targetSlotStatus unconditionally.
const releaseSlots = async (conn, bookingId, targetSlotStatus) => {
  const [bsRows] = await conn.execute(
    "SELECT slot_id FROM booking_slots WHERE booking_id = ? FOR UPDATE",
    [bookingId],
  );
  const slotIds = bsRows.map((r) => r.slot_id);
  if (slotIds.length > 0) {
    const ph = slotIds.map(() => "?").join(",");
    await conn.execute(
      `UPDATE time_slots SET status = ? WHERE id IN (${ph})`,
      [targetSlotStatus, ...slotIds],
    );
  }
  return slotIds;
};

// ── Safe re-lock helper (used only by unreject) ────────────────
// Only sets slots to "pending" if they are currently "available".
// If a slot was grabbed by another booking after the rejection,
// this leaves it alone and returns it in the `conflicts` list so
// the caller can decide how to handle it.
const relockSlots = async (conn, bookingId) => {
  const [bsRows] = await conn.execute(
    "SELECT slot_id FROM booking_slots WHERE booking_id = ? FOR UPDATE",
    [bookingId],
  );
  const slotIds = bsRows.map((r) => r.slot_id);
  if (slotIds.length === 0) return { slotIds, conflicts: [] };

  const ph = slotIds.map(() => "?").join(",");
  const [slotRows] = await conn.execute(
    `SELECT id, status FROM time_slots WHERE id IN (${ph}) FOR UPDATE`,
    slotIds,
  );

  const conflicts = slotRows.filter((s) => s.status !== "available");
  if (conflicts.length > 0) {
    const conflictDesc = conflicts
      .map((s) => `slot ${s.id} is ${s.status}`)
      .join(", ");
    throw appError(
      `Cannot restore booking — one or more slots are no longer free: ${conflictDesc}.`,
      409,
    );
  }

  await conn.execute(
    `UPDATE time_slots SET status = 'pending' WHERE id IN (${ph})`,
    slotIds,
  );
  return { slotIds, conflicts: [] };
};

// ── Create booking ─────────────────────────────────────────────
export const createBooking = async (body) => {
  const {
    name, phone, email, sport_type,
    requested_date, requested_time, duration, notes,
  } = body;

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const bookDate  = parseISO(requested_date);
  const daysAhead = differenceInDays(bookDate, today);

  if (daysAhead < 0) throw appError("Cannot book a date in the past.", 400);
  if (daysAhead > 2) throw appError("Bookings are only accepted up to 3 days ahead.", 400);

  if (daysAhead === 0 && isSlotInPast(requested_date, requested_time)) {
    throw appError(
      `The ${requested_time.slice(0, 5)} slot has already passed. Please choose a future time.`,
      400,
    );
  }

  const timeRx = /^\d{2}:\d{2}(:\d{2})?$/;
  if (!timeRx.test(requested_time)) throw appError("Invalid time format. Use HH:MM.", 400);

  const [[activeCourt]] = await pool.execute(
    "SELECT id FROM courts WHERE status = 'active' LIMIT 1",
  );
  if (!activeCourt) throw appError("No active court available.", 503);

  await ensureInstances(requested_date, activeCourt.id);

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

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

    if (daysAhead === 0) {
      const nowTime = currentTimeStr();
      const filtered = allSlots.filter(
        (s) => String(s.start_time).slice(0, 5) >= nowTime,
      );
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

// ── Approve (pending → confirmed) ─────────────────────────────
export const approveBooking = async (id, court_id) => {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [[booking]] = await conn.execute(
      "SELECT id, status FROM bookings WHERE id = ? FOR UPDATE", [id],
    );
    if (!booking) throw appError("Booking not found.", 404);
    if (booking.status !== "pending")
      throw appError(`Booking is already ${booking.status}.`, 400);

    const [bsRows] = await conn.execute(
      "SELECT slot_id FROM booking_slots WHERE booking_id = ? FOR UPDATE", [id],
    );
    const slotIds = bsRows.map((r) => r.slot_id);

    if (slotIds.length > 0) {
      const ph = slotIds.map(() => "?").join(",");
      const [slots] = await conn.execute(
        `SELECT id, status FROM time_slots WHERE id IN (${ph}) FOR UPDATE`,
        slotIds,
      );
      const notPending = slots.filter((s) => s.status !== "pending");
      if (notPending.length > 0) {
        await conn.rollback();
        throw appError("One or more slots are no longer pending.", 409);
      }
      await conn.execute(
        `UPDATE time_slots SET status = 'booked' WHERE id IN (${ph})`,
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

// ── Reject (pending → rejected) ───────────────────────────────
export const rejectBooking = async (id) => {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [[booking]] = await conn.execute(
      "SELECT id, status FROM bookings WHERE id = ? FOR UPDATE", [id],
    );
    if (!booking) throw appError("Booking not found.", 404);
    if (booking.status !== "pending")
      throw appError(`Cannot reject a ${booking.status} booking.`, 400);

    await releaseSlots(conn, id, "available");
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

// ── Unreject (rejected → pending) ─────────────────────────────
export const unrejectBooking = async (id) => {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [[booking]] = await conn.execute(
      "SELECT id, status, requested_date, requested_time FROM bookings WHERE id = ? FOR UPDATE",
      [id],
    );
    if (!booking) throw appError("Booking not found.", 404);
    if (booking.status !== "rejected")
      throw appError(`Only rejected bookings can be restored. Current: ${booking.status}.`, 400);

    // Re-lock slots back to pending — throws 409 if any slot was grabbed
    // by another booking since the rejection.
    await relockSlots(conn, id);
    await conn.execute("UPDATE bookings SET status = 'pending' WHERE id = ?", [id]);
    await conn.commit();
    return { id: Number(id), displayId: toDisplayId(Number(id)), status: "pending" };
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
};

// ── Unconfirm (confirmed → pending) ───────────────────────────
export const unconfirmBooking = async (id) => {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [[booking]] = await conn.execute(
      "SELECT id, status FROM bookings WHERE id = ? FOR UPDATE", [id],
    );
    if (!booking) throw appError("Booking not found.", 404);
    if (booking.status !== "confirmed")
      throw appError(`Only confirmed bookings can be moved back to pending. Current: ${booking.status}.`, 400);

    await releaseSlots(conn, id, "pending");
    await conn.execute("UPDATE bookings SET status = 'pending' WHERE id = ?", [id]);
    await conn.commit();
    return { id: Number(id), displayId: toDisplayId(Number(id)), status: "pending" };
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
};

// ── Complete (confirmed → completed, admin manual) ─────────────
export const completeBooking = async (id) => {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [[booking]] = await conn.execute(
      "SELECT id, status FROM bookings WHERE id = ? FOR UPDATE", [id],
    );
    if (!booking) throw appError("Booking not found.", 404);
    if (booking.status !== "confirmed")
      throw appError(`Booking must be confirmed to complete. Current: ${booking.status}.`, 400);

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

// ── Auto-complete (cron) ───────────────────────────────────────
export const autoCompleteBookings = async () => {
  const now = new Date();
  const pad  = (n) => String(n).padStart(2, "0");
  const nowDatetime = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ` +
                      `${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [expired] = await conn.execute(
      `SELECT
         b.id,
         b.status,
         ADDTIME(CAST(b.requested_date AS DATETIME), MAX(ts.end_time)) AS ends_at
       FROM bookings b
       JOIN booking_slots bs ON bs.booking_id = b.id
       JOIN time_slots ts    ON ts.id = bs.slot_id
       WHERE b.status IN ('pending', 'confirmed')
       GROUP BY b.id, b.status, b.requested_date
       HAVING ends_at <= ?
       FOR UPDATE`,
      [nowDatetime],
    );

    if (expired.length === 0) {
      await conn.rollback();
      return { processed: 0 };
    }

    let processed = 0;

    for (const booking of expired) {
      const newStatus = booking.status === "confirmed" ? "completed" : "auto_completed";

      await conn.execute(
        "UPDATE bookings SET status = ? WHERE id = ?",
        [newStatus, booking.id],
      );

      const [bsRows] = await conn.execute(
        "SELECT slot_id FROM booking_slots WHERE booking_id = ?",
        [booking.id],
      );
      const slotIds = bsRows.map((r) => r.slot_id);
      if (slotIds.length > 0) {
        const ph = slotIds.map(() => "?").join(",");
        await conn.execute(
          `UPDATE time_slots SET status = 'available' WHERE id IN (${ph})`,
          slotIds,
        );
      }

      processed++;
    }

    await conn.commit();
    return { processed };
  } catch (err) {
    await conn.rollback();
    console.error("[autoComplete] transaction failed:", err.message);
    return { processed: 0, error: err.message };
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