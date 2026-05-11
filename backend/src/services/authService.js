// src/services/authService.js
// Switched from JWT+bcrypt to session-based auth + Argon2id.
import argon2 from "argon2";
import crypto from "crypto";
import pool from "../config/database.js";
import logger from "../utils/logger.js";
import { rotateCsrf } from "../middleware/csrf.js";

const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_MINUTES = 15;

const ARGON2_OPTS = {
  type: argon2.argon2id,
  memoryCost: 65536,   // 64 MB
  timeCost: 3,
  parallelism: 4,
};

// Dummy hash burned during user-not-found path to prevent timing-based enumeration.
// Pre-computed Argon2id hash — same cost as real passwords.
const DUMMY_HASH = await argon2.hash("dummy_timing_equalizer", ARGON2_OPTS);

const appError = (msg, code = 400) =>
  Object.assign(new Error(msg), { statusCode: code, isOperational: true });

// ── attemptLogin ───────────────────────────────────────────────
// Returns the admin row on success; throws on failure.
// Execution order: fetch → lockout check → argon2.verify → update counters
export const attemptLogin = async (username, password) => {
  const norm = username.trim().toLowerCase();

  const [rows] = await pool.execute(
    `SELECT id, username, password_hash, failed_attempts, locked_until
     FROM admins WHERE username = ? LIMIT 1`,
    [norm],
  );
  const admin = rows[0] ?? null;

  // Lockout check BEFORE argon2 (prevents bypass with correct password)
  if (admin?.locked_until && new Date(admin.locked_until) > new Date()) {
    const remaining = Math.ceil((new Date(admin.locked_until) - Date.now()) / 60_000);
    logger.warn("Login attempt on locked account", { username: norm });
    throw appError(
      `Account locked. Try again in ${remaining} minute${remaining !== 1 ? "s" : ""}.`,
      429,
    );
  }

  // Always run argon2 — prevents timing-based username enumeration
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

  // Reset counters on success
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
// Writes user data into an express-session, regenerating the session ID
// first to prevent session fixation.
export const createSession = async (req, res, admin) => {
  // session.regenerate() creates a new session ID — prevents fixation attacks
  await new Promise((resolve, reject) =>
    req.session.regenerate((err) => (err ? reject(err) : resolve())),
  );

  req.session.userId = admin.id;
  req.session.username = admin.username;
  req.session.role = "admin";
  req.session.csrfToken = crypto.randomBytes(32).toString("hex");
  req.session.loginAt = Date.now();
  req.session.ipAddress = req.ip;
  req.session.absoluteExpiry = Date.now() + 24 * 60 * 60 * 1000;  // 24h hard cap

  await new Promise((resolve, reject) =>
    req.session.save((err) => (err ? reject(err) : resolve())),
  );

  // Set the readable CSRF cookie so frontend JS can read and attach to headers
  res.cookie("csrf_token", req.session.csrfToken, {
    httpOnly: false,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: "/api",
    domain: process.env.COOKIE_DOMAIN || undefined,
  });
};

// ── destroySession ─────────────────────────────────────────────
export const destroySession = async (req, res) => {
  await new Promise((resolve) => req.session.destroy(resolve));
  res.clearCookie("session_id", {
    path: "/api", domain: process.env.COOKIE_DOMAIN || undefined,
    secure: true, httpOnly: true, sameSite: "strict",
  });
  res.clearCookie("csrf_token", {
    path: "/api", domain: process.env.COOKIE_DOMAIN || undefined,
    secure: true, sameSite: "strict",
  });
};

// ── hashPassword / verifyPassword ──────────────────────────────
export const hashPassword = (plain) => argon2.hash(plain, ARGON2_OPTS);
export const verifyPassword = (hash, plain) => argon2.verify(hash, plain);

// ── createAdmin ────────────────────────────────────────────────
export const createAdmin = async (username, password) => {
  const norm = username.trim().toLowerCase();
  const complexityRe = /^(?=.*[A-Z])(?=.*[a-z])(?=.*[0-9])(?=.*[^A-Za-z0-9]).{12,}$/;
  if (!complexityRe.test(password)) {
    throw appError(
      "Password must be ≥12 chars with uppercase, lowercase, number and special character.", 400,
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