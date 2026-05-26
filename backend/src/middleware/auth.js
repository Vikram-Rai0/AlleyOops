import argon2 from "argon2";
import crypto from "crypto";
import pool from "../config/database.js";
import logger from "../utils/logger.js";
import { rotateCsrf } from "../middleware/csrf.js";

const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_MINUTES     = 15;

const ARGON2_OPTS = {
  type:        argon2.argon2id,
  memoryCost:  65536,
  timeCost:    3,
  parallelism: 4,
};

const DUMMY_HASH = await argon2.hash("dummy_timing_equalizer", ARGON2_OPTS);

const appError = (msg, code = 400) =>
  Object.assign(new Error(msg), { statusCode: code, isOperational: true });

// ── attemptLogin ───────────────────────────────────────────────
export const attemptLogin = async (username, password) => {
  const norm = username.trim().toLowerCase();

  const [rows] = await pool.execute(
    `SELECT id, username, password_hash, failed_attempts, locked_until
     FROM admins WHERE username = ? LIMIT 1`,
    [norm],
  );
  const admin = rows[0] ?? null;

  if (admin?.locked_until && new Date(admin.locked_until) > new Date()) {
    const remaining = Math.ceil((new Date(admin.locked_until) - Date.now()) / 60_000);
    logger.warn("Login attempt on locked account", { username: norm });
    throw appError(
      `Account locked. Try again in ${remaining} minute${remaining !== 1 ? "s" : ""}.`,
      429,
    );
  }

  const valid = await argon2.verify(admin ? admin.password_hash : DUMMY_HASH, password);

  if (!admin || !valid) {
    if (admin) {
      const newAttempts = (admin.failed_attempts ?? 0) + 1;
      if (newAttempts >= MAX_FAILED_ATTEMPTS) {
        const lockedUntil = new Date(Date.now() + LOCKOUT_MINUTES * 60_000);
        await pool.execute(
          "UPDATE admins SET failed_attempts = ?, locked_until = ? WHERE id = ?",
          [newAttempts, lockedUntil, admin.id],
        );
        logger.warn("Account locked after max failed attempts", { username: norm });
      } else {
        await pool.execute(
          "UPDATE admins SET failed_attempts = ? WHERE id = ?",
          [newAttempts, admin.id],
        );
      }
    }
    throw appError("Invalid username or password.", 401);
  }

  if (admin.failed_attempts > 0 || admin.locked_until) {
    await pool.execute(
      "UPDATE admins SET failed_attempts = 0, locked_until = NULL WHERE id = ?",
      [admin.id],
    );
  }

  logger.info("Successful admin login", { adminId: admin.id, username: norm });
  return admin;
};

// ── createSession ──────────────────────────────────────────────
export const createSession = async (req, res, admin) => {
  await new Promise((resolve, reject) =>
    req.session.regenerate((err) => (err ? reject(err) : resolve())),
  );

  req.session.userId         = admin.id;
  req.session.username       = admin.username;
  req.session.role           = "admin";
  req.session.csrfToken      = crypto.randomBytes(32).toString("hex");
  req.session.loginAt        = Date.now();
  req.session.ipAddress      = req.ip;
  req.session.absoluteExpiry = Date.now() + 24 * 60 * 60 * 1000;

  await new Promise((resolve, reject) =>
    req.session.save((err) => (err ? reject(err) : resolve())),
  );

  // Re-set the csrf_token cookie to match the NEW session token.
  // session.regenerate() destroyed the old session so any cookie set by
  // attachCsrf before login is now stale — rotateCsrf overwrites it with
  // the freshly generated token stored in req.session.csrfToken above.
  rotateCsrf(req, res);
};

// ── destroySession ─────────────────────────────────────────────
export const destroySession = async (req, res) => {
  await new Promise((resolve) => req.session.destroy(resolve));
  res.clearCookie("session_id", {
    secure: process.env.NODE_ENV === "production",
    httpOnly: true,
    sameSite: "lax",
  });
  res.clearCookie("csrf_token", {
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
  });
};

// ── hashPassword / verifyPassword ──────────────────────────────
export const hashPassword  = (plain) => argon2.hash(plain, ARGON2_OPTS);
export const verifyPassword = (hash, plain) => argon2.verify(hash, plain);

// ── createAdmin ────────────────────────────────────────────────
export const createAdmin = async (username, password) => {
  const norm = username.trim().toLowerCase();
  const complexityRe = /^(?=.*[A-Z])(?=.*[a-z])(?=.*[0-9])(?=.*[^A-Za-z0-9]).{12,}$/;
  if (!complexityRe.test(password)) {
    throw appError(
      "Password must be >=12 chars with uppercase, lowercase, number and special character.", 400,
    );
  }
  const [existing] = await pool.execute(
    "SELECT id FROM admins WHERE username = ? LIMIT 1", [norm],
  );
  if (existing.length > 0) throw appError("Username already exists.", 409);

  const hash = await hashPassword(password);
  const [result] = await pool.execute(
    "INSERT INTO admins (username, password_hash) VALUES (?, ?)", [norm, hash],
  );
  logger.info("New admin account created", { username: norm });
  return { id: result.insertId, username: norm };
};

// ── getAdminById ───────────────────────────────────────────────
export const getAdminById = async (id) => {
  const [rows] = await pool.execute(
    "SELECT id, username FROM admins WHERE id = ? LIMIT 1", [id],
  );
  return rows[0] ?? null;
};