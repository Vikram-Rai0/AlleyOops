// src/services/courtService.js
import pool from "../config/database.js";
import { paginate } from "../utils/pagination.js";

const SPORTS        = ["basketball", "pickleball"];
const VALID_STATUSES = ["active", "inactive"];

const error = (msg, code = 400) => {
  const e = new Error(msg);
  e.statusCode   = code;
  e.isOperational = true;
  return e;
};

const validateSport = (sport) => {
  if (sport && !SPORTS.includes(sport)) throw error("Invalid sport type.");
};

const toInt = (v, def) => {
  const n = Math.trunc(Number(v));
  return Number.isFinite(n) && n > 0 ? n : def;
};

const safeId = (id) => {
  const n = toInt(id, null);
  if (!n) throw error("Invalid ID.", 400);
  return n;
};

// ── Public: active courts only ────────────────────────────────
export const getActiveCourts = async ({ sport_type, page, limit }) => {
  validateSport(sport_type);
  const cond   = ["status = ?"];
  const params = ["active"];
  if (sport_type) { cond.push("sport_type = ?"); params.push(sport_type); }
  const where = `WHERE ${cond.join(" AND ")}`;

  const [[{ total }]] = await pool.query(
    `SELECT COUNT(*) AS total FROM courts ${where}`, params,
  );
  const { safeLimit, offset, meta } = paginate(toInt(page, 1), toInt(limit, 10), Number(total));
  const [courts] = await pool.query(
    `SELECT id, court_name, sport_type, hourly_rate, status
     FROM courts ${where}
     ORDER BY court_name ASC
     LIMIT ${safeLimit} OFFSET ${offset}`,
    params,
  );
  return { courts, pagination: meta };
};

// ── Admin: all courts ─────────────────────────────────────────
export const getAllCourts = async ({ sport_type, status, page, limit }) => {
  validateSport(sport_type);
  const cond   = [];
  const params = [];

  if (sport_type) { cond.push("sport_type = ?"); params.push(sport_type); }
  if (status) {
    if (!VALID_STATUSES.includes(status)) throw error("Invalid status.");
    cond.push("status = ?"); params.push(status);
  }

  const where = cond.length ? `WHERE ${cond.join(" AND ")}` : "";
  const [[{ total }]] = await pool.query(
    `SELECT COUNT(*) AS total FROM courts ${where}`, params,
  );
  const { safeLimit, offset, meta } = paginate(toInt(page, 1), toInt(limit, 10), Number(total));
  const [courts] = await pool.query(
    `SELECT id, court_name, sport_type, hourly_rate, status, created_at
     FROM courts ${where}
     ORDER BY sport_type, court_name
     LIMIT ${safeLimit} OFFSET ${offset}`,
    params,
  );
  return { courts, pagination: meta };
};

// REMOVED: createCourt
// Rationale: This is a single-court system. The court record exists in the database
// and is seeded at deployment time. Adding a creation endpoint would allow admins
// to accidentally fragment the single-court model. Update and toggle are sufficient.

// ── Admin: update court ───────────────────────────────────────
export const updateCourt = async (rawId, fields) => {
  const id = safeId(rawId);
  const [[court]] = await pool.execute("SELECT id FROM courts WHERE id = ?", [id]);
  if (!court) throw error("Court not found.", 404);

  const { court_name, hourly_rate, status } = fields;
  if (status && !VALID_STATUSES.includes(status)) throw error("Invalid status.");
  if (hourly_rate !== undefined) {
    const rate = Number(hourly_rate);
    if (!Number.isFinite(rate) || rate < 0) throw error("Invalid hourly rate.");
  }

  await pool.execute(
    `UPDATE courts SET
       court_name  = COALESCE(?, court_name),
       hourly_rate = COALESCE(?, hourly_rate),
       status      = COALESCE(?, status)
     WHERE id = ?`,
    [court_name?.trim() ?? null, hourly_rate ?? null, status ?? null, id],
  );

  const [[updated]] = await pool.execute(
    "SELECT id, court_name, sport_type, hourly_rate, status, created_at FROM courts WHERE id = ?",
    [id],
  );
  return updated;
};

// ── Admin: toggle court status ────────────────────────────────
export const toggleCourtStatus = async (rawId) => {
  const id = safeId(rawId);
  const [[court]] = await pool.execute(
    "SELECT id, status FROM courts WHERE id = ?", [id],
  );
  if (!court) throw error("Court not found.", 404);

  const next = court.status === "active" ? "inactive" : "active";
  await pool.execute("UPDATE courts SET status = ? WHERE id = ?", [next, id]);
  return { id, status: next };
};