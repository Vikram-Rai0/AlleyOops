// src/services/slotService.js
import pool from "../config/database.js";
import { paginate } from "../utils/pagination.js";
import { ensureInstances, todayStr, tomorrowStr, dayAfterStr } from "./slotTemplateService.js";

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

// ── Server time helper ─────────────────────────────────────────
// Returns "HH:MM" in server local time.
// Set TZ=Asia/Kathmandu in your .env so this reflects NPT.
const currentTimeStr = () => {
  const now = new Date();
  return (
    String(now.getHours()).padStart(2, "0") +
    ":" +
    String(now.getMinutes()).padStart(2, "0")
  );
};

// ── Public: today + tomorrow + day-after slots ─────────────────
// Returns { today: [...], tomorrow: [...], day_after: [...] }
// Today's available slots are filtered: past start_times excluded.
// Booked/pending slots that have already started are kept visible
// so users can see the court is occupied.
export const getPublicSlots = async () => {
  const today    = todayStr();
  const tomorrow = tomorrowStr();
  const dayAfter = dayAfterStr();

  const [[court]] = await pool.execute(
    "SELECT id FROM courts WHERE status = 'active' LIMIT 1",
  );
  if (!court) return { today: [], tomorrow: [], day_after: [] };

  await ensureInstances(today,    court.id);
  await ensureInstances(tomorrow, court.id);
  await ensureInstances(dayAfter, court.id);

  const [rows] = await pool.execute(
    `SELECT ts.id, ts.date, ts.start_time, ts.end_time, ts.status,
            ts.template_id, c.hourly_rate
     FROM   time_slots ts
     JOIN   courts c ON ts.court_id = c.id
     WHERE  ts.court_id = ?
       AND  ts.date IN (?, ?, ?)
       AND  ts.status != 'blocked'
     ORDER  BY ts.date ASC, ts.start_time ASC`,
    [court.id, today, tomorrow, dayAfter],
  );

  const norm = (d) =>
    d instanceof Date ? d.toISOString().slice(0, 10) : String(d).slice(0, 10);

  // Filter today's past available slots
  const nowTime = currentTimeStr();

  const todaySlots = rows
    .filter((r) => norm(r.date) === today)
    .filter((r) => {
      const slotStart = String(r.start_time).slice(0, 5);
      // Only hide available slots that are in the past.
      // Keep booked/pending past slots visible (court is occupied).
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
    `SELECT COUNT(*) AS total
     FROM time_slots ts
     JOIN courts c ON ts.court_id = c.id
     ${where}`,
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

// ── Admin: delete a single available slot instance ────────────
export const deleteSlot = async (rawId) => {
  const id = safeId(rawId);
  const [result] = await pool.execute(
    "DELETE FROM time_slots WHERE id = ? AND status = 'available'", [id],
  );
  if (result.affectedRows === 0) {
    throw error("Slot not found or not deletable (booked/pending).", 404);
  }
  return { id, deleted: true };
};