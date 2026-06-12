// src/services/slotTemplateService.js
import pool from "../config/database.js";
import { nstDateStr } from "../utils/nst.js";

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

// ── NST date helpers (exported for slotService) ───────────────
// These are thin wrappers around nst.js so callers in this file
// and in slotService.js can import a single consistent API.
export const todayStr = () => nstDateStr(0);
export const tomorrowStr = () => nstDateStr(1);
export const dayAfterStr = () => nstDateStr(2);

const isValidBookingDate = (dateStr) =>
  dateStr === todayStr() ||
  dateStr === tomorrowStr() ||
  dateStr === dayAfterStr();

const getActiveCourt = async () => {
  const [[court]] = await pool.execute(
    "SELECT id FROM courts WHERE status = 'active' AND deleted_at IS NULL LIMIT 1",
  );
  if (!court) throw error("No active court found.", 503);
  return court;
};

// ── Instance generator ─────────────────────────────────────────
// Uses INSERT IGNORE — idempotent. Module-level lock prevents concurrent
// calls for the same date from racing into a MySQL deadlock.
const _ensureLocks = new Map(); // "courtId:dateStr" → Promise

export const ensureInstances = (dateStr, courtId) => {
  if (!isValidBookingDate(dateStr)) return Promise.resolve();

  const key = `${courtId}:${dateStr}`;

  if (_ensureLocks.has(key)) return _ensureLocks.get(key);

  const work = _doEnsureInstances(dateStr, courtId).finally(() => {
    _ensureLocks.delete(key);
  });

  _ensureLocks.set(key, work);
  return work;
};

async function _doEnsureInstances(dateStr, courtId) {
  const [templates] = await pool.execute(
    `SELECT id, start_time, end_time FROM slot_templates WHERE court_id = ? AND is_active = 1`,
    [courtId],
  );

  if (!templates.length) return;

  const placeholders = templates
    .map(() => "(?, ?, ?, ?, ?, 'available')")
    .join(", ");
  const values = templates.flatMap((tpl) => [
    courtId,
    tpl.id,
    dateStr,
    tpl.start_time,
    tpl.end_time,
  ]);

  await pool.execute(
    `INSERT IGNORE INTO time_slots (court_id, template_id, date, start_time, end_time, status)
     VALUES ${placeholders}`,
    values,
  );
}

// ── Admin: list templates with 3-day instance status ──────────

export const listTemplates = async () => {
  const court = await getActiveCourt();
  const today = todayStr();
  const tomorrow = tomorrowStr();
  const dayAfter = dayAfterStr();

  await Promise.all([
    ensureInstances(today, court.id),
    ensureInstances(tomorrow, court.id),
    ensureInstances(dayAfter, court.id),
  ]);

  const [rows] = await pool.execute(
    `SELECT
       st.id, st.start_time, st.end_time, st.is_active, st.created_at,
       ts_today.id     AS today_slot_id,
       ts_today.status AS today_status,
       ts_tmr.id       AS tomorrow_slot_id,
       ts_tmr.status   AS tomorrow_status,
       ts_da.id        AS day_after_slot_id,
       ts_da.status    AS day_after_status
     FROM slot_templates st
     LEFT JOIN time_slots ts_today ON ts_today.template_id = st.id AND ts_today.date = ?
     LEFT JOIN time_slots ts_tmr   ON ts_tmr.template_id   = st.id AND ts_tmr.date   = ?
     LEFT JOIN time_slots ts_da    ON ts_da.template_id    = st.id AND ts_da.date    = ?
     WHERE st.court_id = ?
     ORDER BY st.start_time ASC`,
    [today, tomorrow, dayAfter, court.id],
  );

return { templates: rows };
};

// ── Admin: create template ─────────────────────────────────────

export const createTemplate = async ({ start_time, end_time }) => {
  if (!start_time || !end_time)
    throw error("start_time and end_time are required.");
  if (start_time >= end_time)
    throw error("Start time must be before end time.");

  const court = await getActiveCourt();

  const [overlap] = await pool.execute(
    `SELECT id FROM slot_templates WHERE court_id = ? AND start_time < ? AND end_time > ?`,
    [court.id, end_time, start_time],
  );
  if (overlap.length > 0)
    throw error("Template overlaps with an existing one.", 409);

  const [result] = await pool.execute(
    `INSERT INTO slot_templates (court_id, start_time, end_time) VALUES (?, ?, ?)`,
    [court.id, start_time, end_time],
  );

  const dates = [todayStr(), tomorrowStr(), dayAfterStr()];
  const placeholders = dates
    .map(() => "(?, ?, ?, ?, ?, 'available')")
    .join(", ");
  const values = dates.flatMap((dateStr) => [
    court.id,
    result.insertId,
    dateStr,
    start_time,
    end_time,
  ]);

  await pool.query(
    `INSERT IGNORE INTO time_slots (court_id, template_id, date, start_time, end_time, status)
     VALUES ${placeholders}`,
    values,
  );

  return {
    id: result.insertId,
    court_id: court.id,
    start_time,
    end_time,
    is_active: 1,
  };
};

// ── Admin: delete template ─────────────────────────────────────

export const deleteTemplate = async (rawId) => {
  const id = safeId(rawId);

  const today = todayStr();
  const tomorrow = tomorrowStr();
  const dayAfter = dayAfterStr();

  const [activeBookings] = await pool.execute(
    `SELECT b.id FROM bookings b
     JOIN booking_slots bs ON bs.booking_id = b.id
     JOIN time_slots ts    ON ts.id = bs.slot_id
     WHERE ts.template_id = ?
       AND ts.date IN (?, ?, ?)
       AND b.status IN ('pending', 'confirmed')
     LIMIT 1`,
    [id, today, tomorrow, dayAfter],
  );
  if (activeBookings.length > 0) {
    throw error(
      "Cannot delete this template — it has a pending or confirmed booking on today, tomorrow, or the day after.",
      409,
    );
  }

  const [slotRows] = await pool.execute(
    `SELECT id FROM time_slots WHERE template_id = ?`,
    [id],
  );
  const slotIds = slotRows.map((r) => r.id);

  if (slotIds.length > 0) {
    const ph = slotIds.map(() => "?").join(",");
    await pool.execute(
      `DELETE FROM booking_slots WHERE slot_id IN (${ph})`,
      slotIds,
    );
    await pool.execute(`DELETE FROM time_slots WHERE id IN (${ph})`, slotIds);
  }

  const [result] = await pool.execute(
    "DELETE FROM slot_templates WHERE id = ?",
    [id],
  );
  if (result.affectedRows === 0) throw error("Template not found.", 404);

  return { id, deleted: true };
};

// ── Admin: toggle slot instance ────────────────────────────────

export const toggleInstance = async ({ template_id, date }) => {
  template_id = safeId(template_id);
  if (!date) throw error("date is required.");

  const today = todayStr();
  const tomorrow = tomorrowStr();
  const dayAfter = dayAfterStr();

  if (date !== today && date !== tomorrow && date !== dayAfter) {
    throw error("Can only toggle slots for today, tomorrow, or the day after.");
  }

  const court = await getActiveCourt();
  await ensureInstances(date, court.id);

  const [[slot]] = await pool.execute(
    `SELECT id, status, start_time, end_time FROM time_slots WHERE template_id = ? AND date = ?`,
    [template_id, date],
  );
  if (!slot) throw error("Slot instance not found.", 404);

  if (slot.status === "pending" || slot.status === "booked") {
    const [[activeBooking]] = await pool.execute(
      `SELECT b.id FROM bookings b
       JOIN booking_slots bs ON bs.booking_id = b.id
       WHERE bs.slot_id = ? AND b.status IN ('pending', 'confirmed') LIMIT 1`,
      [slot.id],
    );
    if (activeBooking) {
      throw error(
        `Cannot toggle — slot has an active ${slot.status} booking.`,
        409,
      );
    }
  }

  const next = slot.status === "available" ? "inactive" : "available";
  await pool.execute("UPDATE time_slots SET status = ? WHERE id = ?", [
    next,
    slot.id,
  ]);

  return {
    id: slot.id,
    template_id,
    date,
    status: next,
    start_time: slot.start_time,
    end_time: slot.end_time,
  };
};
