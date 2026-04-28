// src/services/slotService.js
import pool from "../config/database.js";
import { paginate } from "../utils/pagination.js";

// ── Public: get available slots (for booking form date-picker) ────────────────

export const getAvailableSlots = async ({ court_id, date, sport_type, limit = 50 }) => {
  const conditions = ["ts.status = 'available'"];
  const params     = [];

  if (court_id) {
    if (isNaN(court_id)) {
      const err = new Error("Invalid court_id."); err.statusCode = 400; err.isOperational = true; throw err;
    }
    conditions.push("ts.court_id = ?");
    params.push(Number(court_id));
  }

  if (date) {
    conditions.push("ts.date = ?");
    params.push(date);
  }

  if (sport_type) {
    conditions.push("c.sport_type = ?");
    params.push(sport_type);
  }

  const where   = `WHERE ${conditions.join(" AND ")}`;
  const safeLimit = Math.min(parseInt(limit) || 50, 200);

  const [slots] = await pool.execute(
    `SELECT ts.id, ts.date, ts.start_time, ts.end_time, ts.status,
            c.id AS court_id, c.court_name, c.sport_type, c.hourly_rate
     FROM time_slots ts
     JOIN courts c ON ts.court_id = c.id
     ${where}
     ORDER BY ts.date ASC, ts.start_time ASC
     LIMIT ?`,
    [...params, safeLimit]
  );

  return slots;
};

// ── Admin: list all slots with filters + pagination ───────────────────────────

export const listAllSlots = async ({ page, limit, date, status, sport_type, court_id }) => {
  const conditions = [];
  const params     = [];

  if (date) { conditions.push("ts.date = ?"); params.push(date); }
  if (status) { conditions.push("ts.status = ?"); params.push(status); }
  if (sport_type) { conditions.push("c.sport_type = ?"); params.push(sport_type); }
  if (court_id && !isNaN(court_id)) { conditions.push("ts.court_id = ?"); params.push(Number(court_id)); }

  const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";

  const [[{ total }]] = await pool.execute(
    `SELECT COUNT(*) AS total FROM time_slots ts JOIN courts c ON ts.court_id = c.id ${where}`,
    params
  );

  const { safeLimit, offset, meta } = paginate(page, limit, total);

  const [slots] = await pool.execute(
    `SELECT ts.*, c.court_name, c.sport_type, c.hourly_rate
     FROM time_slots ts
     JOIN courts c ON ts.court_id = c.id
     ${where}
     ORDER BY ts.date DESC, ts.start_time ASC
     LIMIT ? OFFSET ?`,
    [...params, safeLimit, offset]
  );

  return { slots, pagination: meta };
};

// ── Admin: create slot ────────────────────────────────────────────────────────

export const createSlot = async ({ court_id, date, start_time, end_time, status = "available" }) => {
  // Time logic
  if (start_time >= end_time) {
    const err = new Error("Start time must be before end time."); err.statusCode = 400; err.isOperational = true; throw err;
  }

  // Court must exist
  const [[court]] = await pool.execute("SELECT id FROM courts WHERE id = ?", [court_id]);
  if (!court) {
    const err = new Error("Court not found."); err.statusCode = 404; err.isOperational = true; throw err;
  }

  // Overlap check
  const [overlap] = await pool.execute(
    `SELECT id FROM time_slots
     WHERE court_id = ? AND date = ? AND start_time < ? AND end_time > ?`,
    [court_id, date, end_time, start_time]
  );
  if (overlap.length > 0) {
    const err = new Error("Time slot overlaps with an existing slot."); err.statusCode = 409; err.isOperational = true; throw err;
  }

  const [result] = await pool.execute(
    "INSERT INTO time_slots (court_id, date, start_time, end_time, status) VALUES (?, ?, ?, ?, ?)",
    [court_id, date, start_time, end_time, status]
  );

  return { id: result.insertId, court_id, date, start_time, end_time, status };
};

// ── Admin: delete slot (only if available) ────────────────────────────────────

export const deleteSlot = async (id) => {
  const [result] = await pool.execute(
    'DELETE FROM time_slots WHERE id = ? AND status = "available"',
    [Number(id)]
  );
  if (result.affectedRows === 0) {
    const err = new Error("Slot not found or already booked – cannot delete."); err.statusCode = 404; err.isOperational = true; throw err;
  }
  return { id: Number(id), deleted: true };
};
