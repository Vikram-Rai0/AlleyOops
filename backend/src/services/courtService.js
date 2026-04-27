// src/services/courtService.js
import pool from "../config/database.js";
import { paginate } from "../utils/pagination.js";

const ALLOWED_SPORTS = ["basketball", "pickleball"];

// ── Public: list active courts ────────────────────────────────────────────────

export const getActiveCourts = async ({ sport_type, page, limit }) => {
  const conditions = ["status = 'active'"];
  const params = [];

  if (sport_type) {
    if (!ALLOWED_SPORTS.includes(sport_type)) {
      const err = new Error("Invalid sport type.");
      err.statusCode = 400;
      err.isOperational = true;
      throw err;
    }
    conditions.push("sport_type = ?");
    params.push(sport_type);
  }

  const where = `WHERE ${conditions.join(" AND ")}`;

  const [[{ total }]] = await pool.execute(
    `SELECT COUNT(*) AS total FROM courts ${where}`,
    params,
  );

  const { safeLimit, offset, meta } = paginate(page, limit, total);

  const [courts] = await pool.execute(
    `SELECT id, court_name, sport_type, hourly_rate, status
     FROM courts ${where}
     ORDER BY court_name ASC
     LIMIT ? OFFSET ?`,
    [...params, safeLimit, offset],
  );

  return { courts, pagination: meta };
};

// ── Admin: list all courts ────────────────────────────────────────────────────

export const getAllCourts = async ({ sport_type, status, page, limit }) => {
  const conditions = [];
  const params = [];

  if (sport_type) {
    if (!ALLOWED_SPORTS.includes(sport_type)) {
      const err = new Error("Invalid sport type.");
      err.statusCode = 400;
      err.isOperational = true;
      throw err;
    }
    conditions.push("sport_type = ?");
    params.push(sport_type);
  }

  if (status && ["active", "inactive"].includes(status)) {
    conditions.push("status = ?");
    params.push(status);
  }

  const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";

  const [[{ total }]] = await pool.execute(
    `SELECT COUNT(*) AS total FROM courts ${where}`,
    params,
  );

  const { safeLimit, offset, meta } = paginate(page, limit, total);

  const [courts] = await pool.execute(
    `SELECT id, court_name, sport_type, hourly_rate, status, created_at
     FROM courts ${where}
     ORDER BY sport_type ASC, court_name ASC
     LIMIT ? OFFSET ?`,
    [...params, safeLimit, offset],
  );

  return { courts, pagination: meta };
};

// ── Admin: create ─────────────────────────────────────────────────────────────

export const createCourt = async ({ sport_type, court_name, hourly_rate }) => {
  if (!ALLOWED_SPORTS.includes(sport_type)) {
    const err = new Error("Invalid sport type.");
    err.statusCode = 400;
    err.isOperational = true;
    throw err;
  }
  const [result] = await pool.execute(
    "INSERT INTO courts (sport_type, court_name, hourly_rate) VALUES (?, ?, ?)",
    [sport_type, court_name.trim(), Number(hourly_rate)],
  );
  return {
    id: result.insertId,
    sport_type,
    court_name: court_name.trim(),
    hourly_rate: Number(hourly_rate),
    status: "active",
  };
};

// ── Admin: update (partial) ───────────────────────────────────────────────────

export const updateCourt = async (id, fields) => {
  // Verify court exists
  const [[existing]] = await pool.execute(
    "SELECT id FROM courts WHERE id = ?",
    [id],
  );
  if (!existing) {
    const err = new Error("Court not found.");
    err.statusCode = 404;
    err.isOperational = true;
    throw err;
  }

  const { court_name, hourly_rate, status } = fields;

  await pool.execute(
    `UPDATE courts
     SET court_name  = COALESCE(?, court_name),
         hourly_rate = COALESCE(?, hourly_rate),
         status      = COALESCE(?, status)
     WHERE id = ?`,
    [court_name?.trim() ?? null, hourly_rate ?? null, status ?? null, id],
  );

  // Return updated record
  const [[updated]] = await pool.execute(
    "SELECT id, court_name, sport_type, hourly_rate, status FROM courts WHERE id = ?",
    [id],
  );
  return updated;
};

// ── Admin: toggle status ──────────────────────────────────────────────────────
export const toggleCourtStatus = async (id) => {
  const [[court]] = await pool.execute(
    "SELECT id, status FROM courts WHERE id = ?",
    [id],
  );
  if (!court) {
    const err = new Error("Court not found.");
    err.statusCode = 404;
    err.isOperational = true;
    throw err;
  }
  const newStatus = court.status === "active" ? "inactive" : "active";
  await pool.execute("UPDATE courts SET status = ? WHERE id = ?", [
    newStatus,
    id,
  ]);
  return { id: Number(id), status: newStatus };
};
