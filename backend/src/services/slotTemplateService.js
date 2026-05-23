// src/services/slotTemplateService.js
import pool from "../config/database.js";
import { format, addDays } from "date-fns";

const error = (msg, code = 400) => {
  const e = new Error(msg);
  e.statusCode    = code;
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

// ── Date helpers (exported for use in slotService) ─────────────
export const todayStr    = () => format(new Date(), "yyyy-MM-dd");
export const tomorrowStr = () => format(addDays(new Date(), 1), "yyyy-MM-dd");
export const dayAfterStr = () => format(addDays(new Date(), 2), "yyyy-MM-dd");

const isValidBookingDate = (dateStr) =>
  dateStr === todayStr() || dateStr === tomorrowStr() || dateStr === dayAfterStr();

const getActiveCourt = async () => {
  const [[court]] = await pool.execute(
    "SELECT id FROM courts WHERE status = 'active' AND deleted_at IS NULL LIMIT 1",
  );
  if (!court) throw error("No active court found.", 503);
  return court;
};

// ── Instance generator ─────────────────────────────────────────
// Uses INSERT IGNORE — fully idempotent, safe to call concurrently.
// Concurrent calls before a transaction starts cannot create duplicate rows.
export const ensureInstances = async (dateStr, courtId) => {
  if (!isValidBookingDate(dateStr)) return;

  const [templates] = await pool.execute(
    `SELECT id, start_time, end_time FROM slot_templates WHERE court_id = ? AND is_active = 1`,
    [courtId],
  );

  for (const tpl of templates) {
    await pool.execute(
      `INSERT IGNORE INTO time_slots (court_id, template_id, date, start_time, end_time, status)
       VALUES (?, ?, ?, ?, ?, 'available')`,
      [courtId, tpl.id, dateStr, tpl.start_time, tpl.end_time],
    );
  }
};

// ── Admin: list templates with 3-day instance status ──────────

export const listTemplates = async () => {
  const court = await getActiveCourt();
  const today    = todayStr();
  const tomorrow = tomorrowStr();
  const dayAfter = dayAfterStr();

  await ensureInstances(today,    court.id);
  await ensureInstances(tomorrow, court.id);
  await ensureInstances(dayAfter, court.id);

  const [rows] = await pool.execute(
    `SELECT
       st.id, st.start_time, st.end_time, st.is_active, st.created_at,
       (SELECT ts.status FROM time_slots ts WHERE ts.template_id = st.id AND ts.date = ? LIMIT 1) AS today_status,
       (SELECT ts.id     FROM time_slots ts WHERE ts.template_id = st.id AND ts.date = ? LIMIT 1) AS today_slot_id,
       (SELECT ts.status FROM time_slots ts WHERE ts.template_id = st.id AND ts.date = ? LIMIT 1) AS tomorrow_status,
       (SELECT ts.id     FROM time_slots ts WHERE ts.template_id = st.id AND ts.date = ? LIMIT 1) AS tomorrow_slot_id,
       (SELECT ts.status FROM time_slots ts WHERE ts.template_id = st.id AND ts.date = ? LIMIT 1) AS day_after_status,
       (SELECT ts.id     FROM time_slots ts WHERE ts.template_id = st.id AND ts.date = ? LIMIT 1) AS day_after_slot_id
     FROM slot_templates st
     WHERE st.court_id = ?
     ORDER BY st.start_time ASC`,
    [today, today, tomorrow, tomorrow, dayAfter, dayAfter, court.id],
  );

  return { templates: rows, today, tomorrow, dayAfter };
};

// ── Admin: create template ─────────────────────────────────────

export const createTemplate = async ({ start_time, end_time }) => {
  if (!start_time || !end_time) throw error("start_time and end_time are required.");
  if (start_time >= end_time)   throw error("Start time must be before end time.");

  const court = await getActiveCourt();

  const [overlap] = await pool.execute(
    `SELECT id FROM slot_templates WHERE court_id = ? AND start_time < ? AND end_time > ?`,
    [court.id, end_time, start_time],
  );
  if (overlap.length > 0) throw error("Template overlaps with an existing one.", 409);

  const [result] = await pool.execute(
    `INSERT INTO slot_templates (court_id, start_time, end_time) VALUES (?, ?, ?)`,
    [court.id, start_time, end_time],
  );

  for (const dateStr of [todayStr(), tomorrowStr(), dayAfterStr()]) {
    await pool.execute(
      `INSERT IGNORE INTO time_slots (court_id, template_id, date, start_time, end_time, status)
       VALUES (?, ?, ?, ?, ?, 'available')`,
      [court.id, result.insertId, dateStr, start_time, end_time],
    );
  }

  return { id: result.insertId, court_id: court.id, start_time, end_time, is_active: 1 };
};

// ── Admin: delete template ─────────────────────────────────────

export const deleteTemplate = async (rawId) => {
  const id = safeId(rawId);

  const [activeBookings] = await pool.execute(
    `SELECT b.id FROM bookings b
     JOIN booking_slots bs ON bs.booking_id = b.id
     JOIN time_slots ts    ON ts.id = bs.slot_id
     WHERE ts.template_id = ? AND b.status IN ('pending', 'confirmed') LIMIT 1`,
    [id],
  );
  if (activeBookings.length > 0) throw error("Cannot delete template with active bookings.", 409);

  const [slotRows] = await pool.execute(
    `SELECT id FROM time_slots WHERE template_id = ?`,
    [id],
  );
  const slotIds = slotRows.map((r) => r.id);

  if (slotIds.length > 0) {
    const ph = slotIds.map(() => "?").join(",");
    await pool.execute(`DELETE FROM booking_slots WHERE slot_id IN (${ph})`, slotIds);
    await pool.execute(`DELETE FROM time_slots WHERE id IN (${ph})`, slotIds);
  }

  const [result] = await pool.execute("DELETE FROM slot_templates WHERE id = ?", [id]);
  if (result.affectedRows === 0) throw error("Template not found.", 404);

  return { id, deleted: true };
};

// ── Admin: toggle slot instance ────────────────────────────────

export const toggleInstance = async ({ template_id, date }) => {
  template_id = safeId(template_id);
  if (!date) throw error("date is required.");

  const today    = todayStr();
  const tomorrow = tomorrowStr();
  const dayAfter = dayAfterStr();

  if (date !== today && date !== tomorrow && date !== dayAfter) {
    throw error("Can only toggle slots for today, tomorrow, or the day after.");
  }

  const court = await getActiveCourt();
  await ensureInstances(date, court.id);

  const [[slot]] = await pool.execute(
    `SELECT id, status FROM time_slots WHERE template_id = ? AND date = ?`,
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
      throw error(`Cannot toggle — slot has an active ${slot.status} booking.`, 409);
    }
  }

  const next = slot.status === "available" ? "inactive" : "available";
  await pool.execute("UPDATE time_slots SET status = ? WHERE id = ?", [next, slot.id]);

  return { id: slot.id, template_id, date, status: next };
};