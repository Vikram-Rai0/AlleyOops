// src/services/bookingService.js
import { randomUUID } from "node:crypto";
import pool from "../config/database.js";
import logger from "../utils/logger.js";
import { paginate } from "../utils/pagination.js";
import { DISPLAY_OFFSET, toDisplayId } from "../utils/displayId.js";
import { ensureInstances } from "./slotTemplateService.js";
import {
  assertEsewaConfigured,
  createEsewaForm,
  fetchEsewaTransactionStatus,
} from "./esewaService.js";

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

const moneyFromCents = (cents) => (cents / 100).toFixed(2);

const toCents = (amount) => {
  const [whole, fraction = ""] = String(amount).split(".");
  if (!/^\d+$/.test(whole) || !/^\d{0,2}$/.test(fraction)) {
    throw appError("Court price is invalid.", 500);
  }
  return Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
};

const safeTransactionUuid = (value) => {
  if (
    typeof value !== "string" ||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
      value,
    )
  ) {
    throw appError("Invalid payment transaction.", 400);
  }
  return value;
};

// FIX B6: Nepal is UTC+05:45. Using NOW() directly in SQL compares UTC
// timestamps against Nepal local-time slot values, which fires auto-complete
// ~5h45m early. We compute a UTC-adjusted "now" string that, when compared
// against TIMESTAMP(requested_date, requested_time), gives correct results
// regardless of the DB connection timezone setting.
//
// The safest fix without touching database.js is to use CONVERT_TZ in SQL.
// Nepal Standard Time (NST) offset is +05:45 (no DST — NST is fixed).
const NST_OFFSET = "+05:45";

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
       b.status, b.payment_method, b.payment_status, b.total_amount,
       MAX(bp.transaction_uuid) AS transaction_uuid,
       MAX(bp.transaction_code) AS transaction_code,
       MAX(bp.reference_id) AS reference_id,
       MAX(bp.gateway_status) AS gateway_status,
       b.notes, b.created_at, b.updated_at,
       GROUP_CONCAT(bs.slot_id ORDER BY bs.slot_id SEPARATOR ',') AS slot_ids
     FROM bookings b
     LEFT JOIN courts        c  ON c.id  = b.court_id
     LEFT JOIN booking_slots bs ON bs.booking_id = b.id
     LEFT JOIN booking_payments bp ON bp.booking_id = b.id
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
 * Booking rows have one payment row; aggregates keep the slot join one row per booking.
 */
export const listBookings = async ({
  status,
  sport_type,
  search,
  page,
  limit,
  date,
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
  if (date) {
    cond.push("b.requested_date = ?");
    params.push(date);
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
       MAX(c.hourly_rate) AS hourly_rate,
       b.requested_date, b.requested_time, b.duration,
       b.status, b.payment_method, b.payment_status, b.total_amount,
       MAX(bp.transaction_uuid) AS transaction_uuid,
       MAX(bp.transaction_code) AS transaction_code,
       MAX(bp.reference_id) AS reference_id,
       MAX(bp.gateway_status) AS gateway_status,
       b.notes, b.created_at, b.updated_at,
       GROUP_CONCAT(bs.slot_id ORDER BY bs.slot_id SEPARATOR ',') AS slot_ids
     FROM bookings b
     LEFT JOIN courts        c  ON c.id  = b.court_id
     LEFT JOIN booking_slots bs ON bs.booking_id = b.id
     LEFT JOIN booking_payments bp ON bp.booking_id = b.id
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
 * The selected start time must match the first available slot exactly; the
 * remaining slots must form one contiguous block.
 *
 * ensureInstances is called BEFORE the transaction — it uses INSERT IGNORE
 * so it is idempotent under concurrent calls and safe outside a transaction.
 */
export const createBooking = async (body, rawCustomerId) => {
  const customerId = rawCustomerId == null ? null : safeId(rawCustomerId);
  const {
    name, phone, email, sport_type, court_id, payment_method = "cash",
    requested_date, requested_time, duration, notes, expected_total,
  } = body;

  const safeDuration = toInt(duration, null);
  if (!safeDuration || safeDuration < 1 || safeDuration > 5) {
    throw appError("Invalid duration.", 400);
  }
  if (!["cash", "esewa"].includes(payment_method)) {
    throw appError("Invalid payment method.", 400);
  }

  if (payment_method === "esewa") assertEsewaConfigured();

  const requestedCourtId = court_id ? safeId(court_id) : null;
  const courtLookup = requestedCourtId
    ? pool.execute(
        "SELECT id FROM courts WHERE id = ? AND status = 'active' AND deleted_at IS NULL",
        [requestedCourtId],
      )
    : pool.execute(
        "SELECT id FROM courts WHERE status = 'active' AND deleted_at IS NULL ORDER BY id LIMIT 1",
      );
  const [[court]] = await courtLookup;
  if (!court) throw appError("No active court is currently available.", 503);

  await ensureInstances(requested_date, court.id);

  const conn = await pool.getConnection();
  const transactionUuid =
    payment_method === "esewa" ? randomUUID() : null;
  try {
    await conn.beginTransaction();

    const [[lockedCourt]] = await conn.execute(
      `SELECT id, hourly_rate
       FROM courts
       WHERE id = ? AND status = 'active' AND deleted_at IS NULL
       FOR SHARE`,
      [court.id],
    );
    if (!lockedCourt) {
      throw appError("The selected court is no longer available.", 409);
    }

    const totalAmount = moneyFromCents(
      toCents(lockedCourt.hourly_rate) * safeDuration,
    );
    if (toCents(expected_total) !== toCents(totalAmount)) {
      throw appError(
        "The court price changed. Review the updated total before confirming.",
        409,
      );
    }
    const esewaForm =
      payment_method === "esewa"
        ? createEsewaForm({ transactionUuid, amount: totalAmount })
        : null;

    // Lock the selected start and the following available slots.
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
      throw appError(
        `Only ${candidateSlots.length} slot(s) available from ${requested_time}. ` +
        `${safeDuration} needed.`,
        409,
      );
    }

    if (
      String(candidateSlots[0].start_time).slice(0, 5) !==
      String(requested_time).slice(0, 5)
    ) {
      throw appError(`The selected time ${requested_time} is no longer available.`, 409);
    }

    // FIX B4: Validate contiguity — each slot's start_time must equal the
    // previous slot's end_time. A gap (e.g. 09:00-10:00 then 11:00-12:00)
    // means the user requested a continuous block that doesn't exist.
    // Compare as HH:MM strings — they sort/compare correctly lexicographically.
    for (let i = 1; i < candidateSlots.length; i++) {
      const prevEnd   = String(candidateSlots[i - 1].end_time).slice(0, 5);
      const currStart = String(candidateSlots[i].start_time).slice(0, 5);
      if (prevEnd !== currStart) {
        throw appError(
          `No contiguous ${safeDuration}-hour block available from ${requested_time}. ` +
          `A gap exists between ${prevEnd} and ${currStart}.`,
          409,
        );
      }
    }

    const slotIds = candidateSlots.map((s) => s.id);

    // 2. Insert booking row
    const [insertResult] = await conn.execute(
      `INSERT INTO bookings
         (customer_id, name, phone, email, sport_type, court_id,
          requested_date, requested_time, duration, notes, status,
          payment_method, payment_status, total_amount)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?, ?)`,
      [
        customerId,
        name,
        phone,
        email || null,
        sport_type,
        court.id,
        requested_date,
        requested_time,
        safeDuration,
        notes ?? null,
        payment_method,
        payment_method === "esewa" ? "pending" : "unpaid",
        totalAmount,
      ],
    );

    const bookingId = insertResult?.insertId;
    if (!bookingId) {
      throw appError("Booking could not be created — insert returned no ID.", 500);
    }

    await conn.execute(
      `INSERT INTO booking_payments
         (booking_id, transaction_uuid, amount, status, expires_at)
       VALUES (?, ?, ?, ?, ${
         payment_method === "esewa"
           ? "DATE_ADD(NOW(), INTERVAL 5 MINUTE)"
           : "NULL"
       })`,
      [
        bookingId,
        transactionUuid,
        totalAmount,
        payment_method === "esewa" ? "pending" : "unpaid",
      ],
    );

    // 3. Create booking_slots pivot rows
    for (const slotId of slotIds) {
      await conn.execute(
        "INSERT INTO booking_slots (booking_id, slot_id) VALUES (?, ?)",
        [bookingId, slotId],
      );
    }

    // Cash holds wait for staff approval; eSewa holds wait for verification.
    const ph = slotIds.map(() => "?").join(",");
    const lockUntil =
      payment_method === "esewa"
        ? "DATE_ADD(NOW(), INTERVAL 5 MINUTE)"
        : "NULL";
    const [heldSlots] = await conn.execute(
      `UPDATE time_slots
       SET status = 'pending',
           locked_until = ${lockUntil}
       WHERE id IN (${ph}) AND status = 'available'`,
      slotIds,
    );
    if (heldSlots.affectedRows !== slotIds.length) {
      throw appError("One or more selected slots are no longer available.", 409);
    }

    await conn.commit();
    logger.info({ message: "booking:created", bookingId, slotIds });
    return {
      bookingId,
      displayId: toDisplayId(bookingId),
      slotIds,
      paymentMethod: payment_method,
      paymentStatus: payment_method === "esewa" ? "pending" : "unpaid",
      totalAmount,
      transactionUuid,
      esewaForm,
    };
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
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
      "SELECT id, status, payment_method, payment_status, court_id FROM bookings WHERE id = ? FOR UPDATE",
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
    if (
      booking.payment_method !== "cash" ||
      !["unpaid", "unknown"].includes(booking.payment_status)
    ) {
      await conn.rollback();
      throw appError("Only unpaid cash bookings can be approved manually.", 409);
    }
    if (booking.court_id && booking.court_id !== courtId) {
      await conn.rollback();
      throw appError("A booking cannot be assigned to a different court.", 409);
    }

    const [bsRows] = await conn.execute(
      "SELECT slot_id FROM booking_slots WHERE booking_id = ?",
      [id],
    );
    const slotIds = bsRows.map((r) => r.slot_id);

    if (slotIds.length) {
      const ph = slotIds.map(() => "?").join(",");
      // Re-lock slots before mutating
      const [lockedSlots] = await conn.execute(
        `SELECT id, status FROM time_slots WHERE id IN (${ph}) FOR UPDATE`,
        slotIds,
      );
      if (
        lockedSlots.length !== slotIds.length ||
        lockedSlots.some((slot) => slot.status !== "pending")
      ) {
        await conn.rollback();
        throw appError("One or more booking slots are no longer held.", 409);
      }
      await conn.execute(
        `UPDATE time_slots SET status = 'booked', locked_until = NULL WHERE id IN (${ph})`,
        slotIds,
      );
    }

    await conn.execute(
      "UPDATE bookings SET status = 'confirmed', court_id = COALESCE(court_id, ?) WHERE id = ?",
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
      "SELECT id, status, payment_method FROM bookings WHERE id = ? FOR UPDATE",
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
    if (booking.payment_method !== "cash") {
      await conn.rollback();
      throw appError("Online bookings cannot be rejected before payment verification.", 409);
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
 *
 * FIX B9: The original guard `status !== "available"` also blocked the unreject
 * when a slot was `inactive` (admin toggled it off temporarily). This is wrong —
 * `inactive` means the admin disabled the slot on the schedule, but the slot
 * itself isn't taken by another booking.  We now only block on 'pending' or
 * 'booked' (i.e. an active booking holds the slot).  For 'inactive', we
 * re-activate the slot back to 'pending' — the admin chose to unreject the
 * booking so we restore the slot to match.
 */
export const unrejectBooking = async (rawId) => {
  const id = safeId(rawId);

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [[booking]] = await conn.execute(
      "SELECT id, status, payment_method FROM bookings WHERE id = ? FOR UPDATE",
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
    if (booking.payment_method !== "cash") {
      await conn.rollback();
      throw appError("Only cash bookings can be restored manually.", 409);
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

      // FIX B9: Only block if a slot is actively held by another booking
      // ('pending' or 'booked'). 'inactive' just means the admin toggled the
      // schedule off — it's not taken, so we can restore it alongside the booking.
      const hardBlocked = lockRows.filter(
        (s) => s.status === "pending" || s.status === "booked",
      );
      if (hardBlocked.length > 0) {
        await conn.rollback();
        throw appError(
          `${hardBlocked.length} slot(s) are already held by another booking and cannot be restored.`,
          409,
        );
      }

      // Restore all slots (including previously-inactive ones) to 'pending'.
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
      "SELECT id, status, payment_method, payment_status FROM bookings WHERE id = ? FOR UPDATE",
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
    if (
      booking.payment_method !== "cash" ||
      booking.payment_status === "paid"
    ) {
      await conn.rollback();
      throw appError("Paid or online bookings cannot be moved back to pending.", 409);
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

export const markCashPaymentPaid = async (rawId) => {
  const id = safeId(rawId);
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [[booking]] = await conn.execute(
      `SELECT id, status, payment_method, payment_status, total_amount
       FROM bookings WHERE id = ? FOR UPDATE`,
      [id],
    );
    if (!booking) throw appError("Booking not found.", 404);
    if (booking.payment_method !== "cash") {
      throw appError("Only cash bookings can be marked as paid.", 409);
    }
    if (!["confirmed", "completed"].includes(booking.status)) {
      throw appError("Approve the cash booking before marking it paid.", 409);
    }

    if (booking.payment_status !== "paid") {
      await conn.execute(
        "UPDATE bookings SET payment_status = 'paid' WHERE id = ?",
        [id],
      );
      const [updated] = await conn.execute(
        `UPDATE booking_payments
         SET status = 'paid', gateway_status = 'CASH_RECEIVED'
         WHERE booking_id = ?`,
        [id],
      );
      if (!updated.affectedRows) {
        await conn.execute(
          `INSERT INTO booking_payments
             (booking_id, amount, status, gateway_status)
           VALUES (?, ?, 'paid', 'CASH_RECEIVED')`,
          [id, booking.total_amount],
        );
      }
    }

    await conn.commit();
    return {
      id,
      displayId: toDisplayId(id),
      status: booking.status,
      paymentStatus: "paid",
    };
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
};

export const getEsewaPayment = async (rawUuid, rawCustomerId = null) => {
  const transactionUuid = safeTransactionUuid(rawUuid);
  const customerId =
    rawCustomerId === null ? null : safeId(rawCustomerId);
  const [[payment]] = await pool.execute(
    `SELECT bp.booking_id, bp.transaction_uuid, bp.amount, bp.status AS transaction_status,
            bp.expires_at, bp.transaction_code, bp.reference_id,
            b.status AS booking_status, b.payment_status, b.customer_id
     FROM booking_payments bp
     JOIN bookings b ON b.id = bp.booking_id
     WHERE bp.transaction_uuid = ? AND b.payment_method = 'esewa'
       ${customerId === null ? "" : "AND b.customer_id = ?"}`,
    customerId === null ? [transactionUuid] : [transactionUuid, customerId],
  );
  return payment ?? null;
};

export const applyEsewaPaymentStatus = async (
  rawUuid,
  providerResult,
  callbackData,
  rawCustomerId = null,
) => {
  const transactionUuid = safeTransactionUuid(rawUuid);
  const customerId =
    rawCustomerId === null ? null : safeId(rawCustomerId);
  const providerStatus = String(providerResult.status || "").toUpperCase();
  const conn = await pool.getConnection();

  try {
    await conn.beginTransaction();

    const [[payment]] = await conn.execute(
      `SELECT bp.booking_id, bp.transaction_uuid, bp.amount, bp.status AS transaction_status,
              b.status AS booking_status, b.payment_method, b.payment_status,
              TIMESTAMP(b.requested_date, b.requested_time) >
                CONVERT_TZ(NOW(), '+00:00', '${NST_OFFSET}') AS booking_not_started
       FROM booking_payments bp
       JOIN bookings b ON b.id = bp.booking_id
       WHERE bp.transaction_uuid = ?
         ${customerId === null ? "" : "AND b.customer_id = ?"}
       FOR UPDATE`,
      customerId === null ? [transactionUuid] : [transactionUuid, customerId],
    );
    if (!payment || payment.payment_method !== "esewa") {
      throw appError("Payment transaction not found.", 404);
    }

    const [[expiry]] = await conn.execute(
      `SELECT expires_at IS NOT NULL AND expires_at <= NOW() AS expired
       FROM booking_payments WHERE booking_id = ?`,
      [payment.booking_id],
    );
    const isExpired = Boolean(expiry.expired);
    let paymentStatus = payment.transaction_status;
    let bookingStatus = payment.booking_status;
    let releaseSlots = false;
    let confirmBooking = false;

    const isRefundStatus = ["FULL_REFUND", "PARTIAL_REFUND"].includes(
      providerStatus,
    );
    const isTerminalStatus = [
      "paid",
      "failed",
      "cancelled",
      "expired",
      "review_required",
    ].includes(payment.transaction_status);
    if (
      isTerminalStatus &&
      !(payment.transaction_status === "paid" && isRefundStatus) &&
      !(providerStatus === "COMPLETE" && payment.transaction_status !== "paid")
    ) {
      await conn.commit();
      return {
        id: payment.booking_id,
        displayId: toDisplayId(payment.booking_id),
        status: bookingStatus,
        paymentStatus: payment.payment_status,
        transactionStatus: paymentStatus,
        gatewayStatus: providerStatus,
        transactionCode: payment.transaction_code,
        referenceId: payment.reference_id,
      };
    }

    if (providerStatus === "COMPLETE") {
      const canConfirm =
        payment.transaction_status === "pending" &&
        payment.booking_status === "pending" &&
        payment.payment_status === "pending" &&
        !isExpired &&
        Boolean(payment.booking_not_started);

      if (canConfirm) {
        const [slotRows] = await conn.execute(
          `SELECT ts.id, ts.status, ts.locked_until,
                  ts.locked_until > NOW() AS lock_valid
           FROM booking_slots bs
           JOIN time_slots ts ON ts.id = bs.slot_id
           WHERE bs.booking_id = ?
           FOR UPDATE`,
          [payment.booking_id],
        );
        const hasValidHold =
          slotRows.length > 0 &&
          slotRows.every(
            (slot) =>
              slot.status === "pending" &&
              Boolean(slot.lock_valid),
          );

        if (hasValidHold) {
          const slotIds = slotRows.map((slot) => slot.id);
          const placeholders = slotIds.map(() => "?").join(",");
          const [bookedSlots] = await conn.execute(
            `UPDATE time_slots SET status = 'booked', locked_until = NULL
             WHERE id IN (${placeholders}) AND status = 'pending'`,
            slotIds,
          );
          if (bookedSlots.affectedRows !== slotRows.length) {
            throw appError("Unable to confirm every paid booking slot.", 409);
          }
          bookingStatus = "confirmed";
          paymentStatus = "paid";
          confirmBooking = true;
        } else {
          paymentStatus = "review_required";
          if (bookingStatus === "pending") {
            bookingStatus = "rejected";
            releaseSlots = true;
          }
        }
      } else {
        paymentStatus = "review_required";
        if (bookingStatus === "pending") {
          bookingStatus = "rejected";
          releaseSlots = true;
        }
      }
    } else if (isRefundStatus) {
      paymentStatus = "review_required";
      if (bookingStatus === "pending") {
        bookingStatus = "rejected";
        releaseSlots = true;
      }
    } else if (providerStatus === "FAILED") {
      paymentStatus = "failed";
      if (bookingStatus === "pending") {
        bookingStatus = "rejected";
        releaseSlots = true;
      }
    } else if (["CANCELED", "CANCELLED"].includes(providerStatus)) {
      paymentStatus = "cancelled";
      if (bookingStatus === "pending") {
        bookingStatus = "rejected";
        releaseSlots = true;
      }
    } else if (isExpired) {
      paymentStatus =
        providerStatus === "AMBIGUOUS" ? "review_required" : "expired";
      if (bookingStatus === "pending") {
        bookingStatus = "rejected";
        releaseSlots = true;
      }
    } else {
      paymentStatus = "pending";
    }

    if (releaseSlots) {
      const [slots] = await conn.execute(
        `SELECT ts.id
         FROM booking_slots bs
         JOIN time_slots ts ON ts.id = bs.slot_id
         WHERE bs.booking_id = ? AND ts.status = 'pending'
         FOR UPDATE`,
        [payment.booking_id],
      );
      if (slots.length) {
        const slotIds = slots.map((slot) => slot.id);
        const placeholders = slotIds.map(() => "?").join(",");
        await conn.execute(
          `UPDATE time_slots SET status = 'available', locked_until = NULL
           WHERE id IN (${placeholders}) AND status = 'pending'`,
          slotIds,
        );
      }
    }

    await conn.execute(
      `UPDATE booking_payments
       SET status = ?, gateway_status = ?, transaction_code = COALESCE(?, transaction_code),
           reference_id = COALESCE(?, reference_id)
       WHERE booking_id = ?`,
      [
        paymentStatus,
        providerStatus || null,
        callbackData?.transaction_code ?? null,
        providerResult.ref_id ?? null,
        payment.booking_id,
      ],
    );
    await conn.execute(
      "UPDATE bookings SET status = ?, payment_status = ? WHERE id = ?",
      [
        bookingStatus,
        paymentStatus,
        payment.booking_id,
      ],
    );

    const [slotRows] = await conn.execute(
      "SELECT slot_id FROM booking_slots WHERE booking_id = ?",
      [payment.booking_id],
    );
    await conn.commit();

    return {
      id: payment.booking_id,
      displayId: toDisplayId(payment.booking_id),
      status: bookingStatus,
      paymentStatus,
      transactionStatus: paymentStatus,
      gatewayStatus: providerStatus,
      transactionCode: callbackData?.transaction_code ?? payment.transaction_code,
      referenceId: providerResult.ref_id ?? payment.reference_id,
      slotIds: slotRows.map((row) => row.slot_id),
      changed:
        confirmBooking ||
        bookingStatus !== payment.booking_status ||
        paymentStatus !== payment.payment_status ||
        paymentStatus !== payment.transaction_status,
    };
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
};

export const verifyEsewaPayment = async (
  rawUuid,
  callbackData,
  rawCustomerId = null,
) => {
  const transactionUuid = safeTransactionUuid(rawUuid);
  const payment = await getEsewaPayment(transactionUuid, rawCustomerId);
  if (!payment) throw appError("Payment transaction not found.", 404);

  const providerResult = await fetchEsewaTransactionStatus({
    transactionUuid,
    amount: payment.amount,
  });
  return applyEsewaPaymentStatus(
    transactionUuid,
    providerResult,
    callbackData,
    rawCustomerId,
  );
};

export const reconcileExpiringEsewaPayments = async () => {
  const [payments] = await pool.execute(
    `SELECT transaction_uuid
     FROM booking_payments
     WHERE status = 'pending'
       AND expires_at > NOW()
       AND expires_at <= DATE_ADD(NOW(), INTERVAL 1 MINUTE)
     ORDER BY expires_at ASC
     LIMIT 10`,
  );
  const changed = [];

  for (let index = 0; index < payments.length; index += 3) {
    const batch = payments.slice(index, index + 3);
    const results = await Promise.all(
      batch.map(async ({ transaction_uuid }) => {
        try {
          const result = await verifyEsewaPayment(transaction_uuid);
          return result.changed ? result : null;
        } catch (err) {
          logger.warn({
            message: "eSewa payment reconciliation failed",
            transactionUuid: transaction_uuid,
            error: err.message,
          });
          return null;
        }
      }),
    );
    changed.push(...results.filter(Boolean));
  }

  return changed;
};

/**
 * Auto-complete expired bookings.  Called by the cron job every 60 seconds.
 *
 * Two transitions:
 *   confirmed + end-time in the past   → 'completed'
 *   pending   + start-time in the past → 'auto_completed'  (admin never approved)
 *
 * FIX B6: requested_date / requested_time are stored in Nepal local time
 * (NST = UTC+05:45). The database connection uses timezone:'Z' (UTC), so
 * NOW() returns UTC. We use CONVERT_TZ(NOW(), '+00:00', '+05:45') to get
 * "current time in Nepal" as a comparable timestamp. This is a fixed offset —
 * Nepal has no DST.
 *
 * Returns { processed, completedIds } so the job layer can emit socket events.
 */
export const autoCompleteBookings = async () => {
  const conn = await pool.getConnection();
  const completedList = [];

  try {
    await conn.beginTransaction();

    // FIX B6: Nepal local "now" for comparison against Nepal-time slot values.
    // CONVERT_TZ(NOW(), '+00:00', '+05:45') gives us the current instant
    // expressed as a Nepal wall-clock timestamp, so comparisons against
    // TIMESTAMP(requested_date, requested_time) are apples-to-apples.
    const nepalNow = `CONVERT_TZ(NOW(), '+00:00', '${NST_OFFSET}')`;

    // ── 1. confirmed bookings whose end-time has passed → completed ──────
    const [confirmedExpired] = await conn.execute(
      `SELECT id FROM bookings
       WHERE status = 'confirmed'
         AND TIMESTAMPADD(HOUR, duration, TIMESTAMP(requested_date, requested_time)) < ${nepalNow}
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

    // Payment holds expire after eSewa's five-minute checkout window.
    const [expiredPayments] = await conn.execute(
      `SELECT b.id, b.status
       FROM bookings b
       JOIN booking_payments bp ON bp.booking_id = b.id
       WHERE b.status IN ('pending', 'auto_completed', 'rejected')
         AND b.payment_method = 'esewa'
         AND bp.status = 'pending'
         AND bp.expires_at <= NOW()
       FOR UPDATE`,
    );

    for (const row of expiredPayments) {
      const [bsRows] = await conn.execute(
        "SELECT slot_id FROM booking_slots WHERE booking_id = ?",
        [row.id],
      );
      const slotIds = bsRows.map((slot) => slot.slot_id);

      if (slotIds.length && row.status === "pending") {
        const placeholders = slotIds.map(() => "?").join(",");
        await conn.execute(
          `UPDATE time_slots SET status = 'available', locked_until = NULL
           WHERE id IN (${placeholders}) AND status = 'pending'`,
          slotIds,
        );
      }

      await conn.execute(
        "UPDATE booking_payments SET status = 'expired', gateway_status = 'EXPIRED' WHERE booking_id = ?",
        [row.id],
      );
      await conn.execute(
        `UPDATE bookings
         SET status = IF(status = 'pending', 'rejected', status),
             payment_status = 'expired'
         WHERE id = ?`,
        [row.id],
      );
      completedList.push({
        id: row.id,
        displayId: toDisplayId(row.id),
        status: row.status === "pending" ? "rejected" : row.status,
        paymentStatus: "expired",
        slotIds,
      });
    }

    // ── 2. pending bookings whose start-time has passed → auto_completed ─
    const [pendingExpired] = await conn.execute(
      `SELECT id FROM bookings
       WHERE status = 'pending'
         AND TIMESTAMP(requested_date, requested_time) < ${nepalNow}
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
          `UPDATE time_slots SET status = 'available', locked_until = NULL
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