// src/services/bookingService.js
import pool from "../config/database.js";
import logger from "../utils/logger.js";
import { paginate } from "../utils/pagination.js";
import { DISPLAY_OFFSET, toDisplayId } from "../utils/displayId.js";
import { ensureInstances } from "./slotTemplateService.js";

// ── Helpers ───────────────────────────────────────────────────────────────

const appError = (msg, code = 400) => {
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
  if (!n) throw appError("Invalid ID.", 400);
  return n;
};

// ── Public helpers ────────────────────────────────────────────────────────

/**
 * Fetch a batch of time_slot rows by their primary keys.
 * Used by controllers to collect updated slot state for socket emission.
 */
export const getSlotsByIds = async (slotIds) => {
  if (!slotIds?.length) return [];
  const ph = slotIds.map(() => "?").join(",");
  const [slots] = await pool.execute(
    `SELECT id, date, start_time, end_time, status FROM time_slots WHERE id IN (${ph})`,
    slotIds,
  );
  return slots;
};

// ── Read operations ───────────────────────────────────────────────────────

/**
 * Fetch a single booking with its associated court and slot_ids CSV.
 * slot_ids is returned as a comma-separated string (e.g. "735,736") for
 * compatibility with the parseSlotIds helper in bookingController.
 *
 * NOTE: dateStrings:true in database.js ensures requested_date is returned
 * as '2026-05-16' (string), not a JS Date object.
 */
export const getBookingById = async (rawId) => {
  const id = safeId(rawId);
  const [[booking]] = await pool.execute(
    `SELECT
       b.id,
       CONCAT('BK-', LPAD(b.id + ${DISPLAY_OFFSET}, 4, '0')) AS display_id,
       b.name, b.email, b.phone, b.sport_type,
       b.court_id,
       MAX(c.court_name)   AS court_name,
       MAX(c.hourly_rate)  AS hourly_rate,
       b.requested_date, b.requested_time, b.duration,
       b.status, b.notes, b.created_at, b.updated_at,
       GROUP_CONCAT(bs.slot_id ORDER BY bs.slot_id SEPARATOR ',') AS slot_ids
     FROM bookings b
     LEFT JOIN courts        c  ON c.id  = b.court_id
     LEFT JOIN booking_slots bs ON bs.booking_id = b.id
     WHERE b.id = ?
     GROUP BY b.id`,
    [id],
  );
  return booking ?? null;
};

/**
 * Paginated booking list for the admin panel.
 * Supports filtering by status, sport_type, and free-text search
 * (name / phone / email).
 *
 * Valid status values (mirrors DB enum):
 *   pending | confirmed | rejected | completed | auto_completed
 */
export const listBookings = async ({
  status,
  sport_type,
  search,
  page,
  limit,
}) => {
  const cond = [],
    params = [];

  if (status) {
    cond.push("b.status = ?");
    params.push(status);
  }
  if (sport_type) {
    cond.push("b.sport_type = ?");
    params.push(sport_type);
  }
  if (search) {
    cond.push("(b.name LIKE ? OR b.phone LIKE ? OR b.email LIKE ?)");
    params.push(`%${search}%`, `%${search}%`, `%${search}%`);
  }

  const where = cond.length ? `WHERE ${cond.join(" AND ")}` : "";

  const [[{ total }]] = await pool.execute(
    `SELECT COUNT(*) AS total FROM bookings b ${where}`,
    params,
  );

  const { safeLimit, offset, meta } = paginate(
    toInt(page, 1),
    toInt(limit, 10),
    Number(total),
  );

  const [bookings] = await pool.execute(
    `SELECT
       b.id,
       CONCAT('BK-', LPAD(b.id + ${DISPLAY_OFFSET}, 4, '0')) AS display_id,
       b.name, b.email, b.phone, b.sport_type,
       b.court_id,
       MAX(c.court_name)  AS court_name,
       b.requested_date, b.requested_time, b.duration,
       b.status, b.notes, b.created_at, b.updated_at,
       GROUP_CONCAT(bs.slot_id ORDER BY bs.slot_id SEPARATOR ',') AS slot_ids
     FROM bookings b
     LEFT JOIN courts        c  ON c.id  = b.court_id
     LEFT JOIN booking_slots bs ON bs.booking_id = b.id
     ${where}
     GROUP BY b.id
     ORDER BY b.created_at DESC
     LIMIT ${safeLimit} OFFSET ${offset}`,
    params,
  );

  return { bookings, pagination: meta };
};

// ── Write operations ──────────────────────────────────────────────────────

/**
 * Create a new booking.
 *
 * Slot selection strategy: find `duration` available slots starting at or
 * after requested_time on requested_date, ordered by start_time.  This
 * matches the observed data: a 2-hour booking at 09:00 grabs slots at
 * 09:00–10:00 and 10:00–11:00.
 *
 * ensureInstances is called BEFORE the transaction — it uses INSERT IGNORE
 * so it is idempotent under concurrent calls and safe outside a transaction.
 */
export const createBooking = async (body) => {
  const {
    name, phone, email, sport_type,
    requested_date, requested_time, duration, notes,
  } = body;

  const safeDuration = toInt(duration, null);
  if (!safeDuration || safeDuration < 1 || safeDuration > 5) {
    throw appError("Invalid duration.", 400);
  }

// Revert to sport-agnostic court lookup
const [[court]] = await pool.execute(
  "SELECT id FROM courts WHERE status = 'active' AND deleted_at IS NULL LIMIT 1",
);
if (!court) throw appError("No active court is currently available.", 503);

  await ensureInstances(requested_date, court.id);

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    // 1. Lock exactly `safeDuration` available slots from requested_time
    const [candidateSlots] = await conn.execute(
      `SELECT id, start_time, end_time
       FROM time_slots
       WHERE court_id = ?
         AND date = ?
         AND start_time >= ?
         AND status = 'available'
         AND (locked_until IS NULL OR locked_until < NOW())
       ORDER BY start_time ASC
       LIMIT ${safeDuration}
       FOR UPDATE`,
      [court.id, requested_date, requested_time],
    );

    if (candidateSlots.length < safeDuration) {
      await conn.rollback();
      throw appError(
        `Only ${candidateSlots.length} slot(s) available from ${requested_time}. ` +
          `${safeDuration} needed.`,
        409,
      );
    }

    const slotIds = candidateSlots.map((s) => s.id);

    // 2. Insert booking row
    const [insertResult] = await conn.execute(
      `INSERT INTO bookings
         (name, phone, email, sport_type, court_id,
          requested_date, requested_time, duration, notes, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending')`,
      [
        name,
        phone,
        email ?? null,
        sport_type,
        court.id,
        requested_date,
        requested_time,
        safeDuration,
        notes ?? null,
      ],
    );

    const bookingId = insertResult?.insertId;
    if (!bookingId) {
      await conn.rollback();
      throw appError("Booking could not be created — insert returned no ID.", 500);
    }

    // 3. Create booking_slots pivot rows
    for (const slotId of slotIds) {
      await conn.execute(
        "INSERT INTO booking_slots (booking_id, slot_id) VALUES (?, ?)",
        [bookingId, slotId],
      );
    }

    // 4. Mark slots as pending (held, awaiting admin approval)
    const ph = slotIds.map(() => "?").join(",");
    await conn.execute(
      `UPDATE time_slots SET status = 'pending' WHERE id IN (${ph})`,
      slotIds,
    );

    await conn.commit();
    logger.info({ message: "booking:created", bookingId, slotIds });
    return { bookingId, displayId: toDisplayId(bookingId), slotIds };
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();   // note: release(), not conn.release() wrapped in await — release is sync in mysql2
  }
};

/**
 * Approve a pending booking: pending → confirmed, slots → booked.
 * court_id is required — the admin selects which court to assign.
 */
export const approveBooking = async (rawId, rawCourtId) => {
  const id = safeId(rawId);
  const courtId = safeId(rawCourtId);

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [[booking]] = await conn.execute(
      "SELECT id, status FROM bookings WHERE id = ? FOR UPDATE",
      [id],
    );
    if (!booking) {
      await conn.rollback();
      throw appError("Booking not found.", 404);
    }
    if (booking.status !== "pending") {
      await conn.rollback();
      throw appError(`Cannot approve a '${booking.status}' booking.`, 409);
    }

    const [bsRows] = await conn.execute(
      "SELECT slot_id FROM booking_slots WHERE booking_id = ?",
      [id],
    );
    const slotIds = bsRows.map((r) => r.slot_id);

    if (slotIds.length) {
      const ph = slotIds.map(() => "?").join(",");
      // Re-lock slots before mutating
      await conn.execute(
        `SELECT id FROM time_slots WHERE id IN (${ph}) FOR UPDATE`,
        slotIds,
      );
      await conn.execute(
        `UPDATE time_slots SET status = 'booked' WHERE id IN (${ph})`,
        slotIds,
      );
    }

    await conn.execute(
      "UPDATE bookings SET status = 'confirmed', court_id = ? WHERE id = ?",
      [courtId, id],
    );

    await conn.commit();
    return { id, displayId: toDisplayId(id), status: "confirmed" };
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
};

/**
 * Reject a pending booking: pending → rejected, slots → available.
 */
export const rejectBooking = async (rawId) => {
  const id = safeId(rawId);

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [[booking]] = await conn.execute(
      "SELECT id, status FROM bookings WHERE id = ? FOR UPDATE",
      [id],
    );
    if (!booking) {
      await conn.rollback();
      throw appError("Booking not found.", 404);
    }
    if (booking.status !== "pending") {
      await conn.rollback();
      throw appError(`Cannot reject a '${booking.status}' booking.`, 409);
    }

    const [bsRows] = await conn.execute(
      "SELECT slot_id FROM booking_slots WHERE booking_id = ?",
      [id],
    );
    const slotIds = bsRows.map((r) => r.slot_id);

    if (slotIds.length) {
      const ph = slotIds.map(() => "?").join(",");
      await conn.execute(
        `SELECT id FROM time_slots WHERE id IN (${ph}) FOR UPDATE`,
        slotIds,
      );
      // Only free slots that are still in 'pending' state — don't overwrite
      // a slot that another concurrent booking already moved to 'booked'.
      await conn.execute(
        `UPDATE time_slots SET status = 'available' WHERE id IN (${ph}) AND status = 'pending'`,
        slotIds,
      );
    }

    await conn.execute("UPDATE bookings SET status = 'rejected' WHERE id = ?", [
      id,
    ]);
    await conn.commit();
    return { id, displayId: toDisplayId(id), status: "rejected" };
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
};

/**
 * Restore a rejected booking to pending: rejected → pending, slots → pending.
 * Guards against re-activating slots already taken by another booking.
 */
export const unrejectBooking = async (rawId) => {
  const id = safeId(rawId);

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [[booking]] = await conn.execute(
      "SELECT id, status FROM bookings WHERE id = ? FOR UPDATE",
      [id],
    );
    if (!booking) {
      await conn.rollback();
      throw appError("Booking not found.", 404);
    }
    if (booking.status !== "rejected") {
      await conn.rollback();
      throw appError(`Cannot unreject a '${booking.status}' booking.`, 409);
    }

    const [bsRows] = await conn.execute(
      "SELECT slot_id FROM booking_slots WHERE booking_id = ?",
      [id],
    );
    const slotIds = bsRows.map((r) => r.slot_id);

    if (slotIds.length) {
      const ph = slotIds.map(() => "?").join(",");
      const [lockRows] = await conn.execute(
        `SELECT id, status FROM time_slots WHERE id IN (${ph}) FOR UPDATE`,
        slotIds,
      );

      // Prevent re-activation if any slot was already taken
      const taken = lockRows.filter((s) => s.status !== "available");
      if (taken.length > 0) {
        await conn.rollback();
        throw appError(`${taken.length} slot(s) are no longer available.`, 409);
      }

      await conn.execute(
        `UPDATE time_slots SET status = 'pending' WHERE id IN (${ph})`,
        slotIds,
      );
    }

    await conn.execute("UPDATE bookings SET status = 'pending' WHERE id = ?", [
      id,
    ]);
    await conn.commit();
    return { id, displayId: toDisplayId(id), status: "pending" };
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
};

/**
 * Move a confirmed booking back to pending: confirmed → pending, slots → pending.
 */
export const unconfirmBooking = async (rawId) => {
  const id = safeId(rawId);

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [[booking]] = await conn.execute(
      "SELECT id, status FROM bookings WHERE id = ? FOR UPDATE",
      [id],
    );
    if (!booking) {
      await conn.rollback();
      throw appError("Booking not found.", 404);
    }
    if (booking.status !== "confirmed") {
      await conn.rollback();
      throw appError(`Cannot unconfirm a '${booking.status}' booking.`, 409);
    }

    const [bsRows] = await conn.execute(
      "SELECT slot_id FROM booking_slots WHERE booking_id = ?",
      [id],
    );
    const slotIds = bsRows.map((r) => r.slot_id);

    if (slotIds.length) {
      const ph = slotIds.map(() => "?").join(",");
      await conn.execute(
        `SELECT id FROM time_slots WHERE id IN (${ph}) FOR UPDATE`,
        slotIds,
      );
      await conn.execute(
        `UPDATE time_slots SET status = 'pending' WHERE id IN (${ph}) AND status = 'booked'`,
        slotIds,
      );
    }

    await conn.execute("UPDATE bookings SET status = 'pending' WHERE id = ?", [
      id,
    ]);
    await conn.commit();
    return { id, displayId: toDisplayId(id), status: "pending" };
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
};

/**
 * Manually mark a confirmed booking as completed: confirmed → completed.
 * Slot statuses are not changed here — they remain 'booked' to preserve the
 * audit trail.  The auto-complete job handles the same transition automatically.
 */
export const completeBooking = async (rawId) => {
  const id = safeId(rawId);

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [[booking]] = await conn.execute(
      "SELECT id, status FROM bookings WHERE id = ? FOR UPDATE",
      [id],
    );
    if (!booking) {
      await conn.rollback();
      throw appError("Booking not found.", 404);
    }
    if (booking.status !== "confirmed") {
      await conn.rollback();
      throw appError(`Cannot complete a '${booking.status}' booking.`, 409);
    }

    await conn.execute(
      "UPDATE bookings SET status = 'completed' WHERE id = ?",
      [id],
    );
    await conn.commit();
    return { id, displayId: toDisplayId(id), status: "completed" };
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
};

/**
 * Auto-complete expired bookings.  Called by the cron job every 60 seconds.
 *
 * Two transitions:
 *   confirmed + end-time in the past   → 'completed'
 *   pending   + start-time in the past → 'auto_completed'  (admin never approved)
 *
 * Returns { processed, completedIds } so the job layer can emit socket events.
 *
 * NOTE on timezone: database.js uses timezone:'Z' (UTC) so NOW() is UTC.
 * requested_date / requested_time are stored in Nepal local time (UTC+5:45).
 * In practice the ~5h45m offset means auto-completion fires early-morning
 * UTC for Nepal daytime slots.  To fix precisely, change timezone to '+05:45'
 * in database.js.
 */
export const autoCompleteBookings = async () => {
  const conn = await pool.getConnection();
  const completedList = [];

  try {
    await conn.beginTransaction();

    // ── 1. confirmed bookings whose end-time has passed → completed ──────
    const [confirmedExpired] = await conn.execute(
      `SELECT id FROM bookings
       WHERE status = 'confirmed'
         AND TIMESTAMPADD(HOUR, duration, TIMESTAMP(requested_date, requested_time)) < NOW()
       FOR UPDATE`,
    );

    for (const row of confirmedExpired) {
      await conn.execute(
        "UPDATE bookings SET status = 'completed' WHERE id = ?",
        [row.id],
      );
      const [bsRows] = await conn.execute(
        "SELECT slot_id FROM booking_slots WHERE booking_id = ?",
        [row.id],
      );
      completedList.push({
        id: row.id,
        displayId: toDisplayId(row.id),
        status: "completed",
        slotIds: bsRows.map((r) => r.slot_id),
      });
    }

    // ── 2. pending bookings whose start-time has passed → auto_completed ─
    const [pendingExpired] = await conn.execute(
      `SELECT id FROM bookings
       WHERE status = 'pending'
         AND TIMESTAMP(requested_date, requested_time) < NOW()
       FOR UPDATE`,
    );

    for (const row of pendingExpired) {
      const [bsRows] = await conn.execute(
        "SELECT slot_id FROM booking_slots WHERE booking_id = ?",
        [row.id],
      );
      const slotIds = bsRows.map((r) => r.slot_id);

      if (slotIds.length) {
        const ph = slotIds.map(() => "?").join(",");
        // Free the slots so the date can be reused/archived cleanly
        await conn.execute(
          `UPDATE time_slots SET status = 'available'
           WHERE id IN (${ph}) AND status = 'pending'`,
          slotIds,
        );
      }

      await conn.execute(
        "UPDATE bookings SET status = 'auto_completed' WHERE id = ?",
        [row.id],
      );
      completedList.push({
        id: row.id,
        displayId: toDisplayId(row.id),
        status: "auto_completed",
        slotIds,
      });
    }

    await conn.commit();

    const processed = completedList.length;
    if (processed > 0) {
      logger.info({ message: "autoComplete:done", processed });
    }
    return { processed, completedIds: completedList };
  } catch (err) {
    await conn.rollback();
    logger.error({
      message: "autoComplete:failed",
      error: err.message,
      stack: err.stack,
    });
    return { processed: 0, completedIds: [] };
  } finally {
    conn.release();
  }
};
