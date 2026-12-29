// src/services/authService.js
import argon2  from "argon2";
import crypto  from "crypto";
import pool    from "../config/database.js";
import logger  from "../utils/logger.js";
import { rotateCsrf } from "../middleware/csrf.js";
import { ADMIN_SESSION_MAX_AGE_MS } from "../utils/sessionLimits.js";

// ── Constants ─────────────────────────────────────────────────────────────

const isProd = process.env.NODE_ENV === "production";

const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_MINUTES     = 15;

// argon2id parameters — explicit so they never silently change with library
// upgrades.  Matches the hashes already stored in the admins table.
const ARGON2_OPTS = {
  type:         argon2.argon2id,
  memoryCost:   65536, // 64 MiB
  timeCost:     3,
  parallelism:  4,
};

// Pre-computed hash used for timing equalisation when the username is not
// found.  Prevents an attacker from enumerating valid usernames by measuring
// the response time difference between "user not found" (instant) and "wrong
// password" (argon2 verify takes ~100ms).
// Value is a valid argon2id hash of an arbitrary string; never compared
// successfully — it is only verified to consume the same CPU time.
const DUMMY_HASH =
  "$argon2id$v=19$m=65536,t=3,p=4$AAAAAAAAAAAAAAAAAAAAAA$" +
  "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA";

// ── Internal helpers ──────────────────────────────────────────────────────

const appError = (msg, code = 400) => {
  const e = new Error(msg);
  e.statusCode    = code;
  e.isOperational = true;
  return e;
};

// ── Public API ────────────────────────────────────────────────────────────

/**
 * Verify username + password.  Returns the admin row on success.
 * Throws an operational error on failure (wrong password, account locked).
 *
 * Schema: admins(id, username, password_hash, failed_attempts, locked_until)
 */
export const attemptLogin = async (username, password) => {
  const norm = username.trim().toLowerCase();

  // 1. Fetch admin — use a single query; timing equalisation covers the
  //    "not found" case below.
  const [[admin]] = await pool.execute(
    `SELECT id, username, password_hash, failed_attempts, locked_until
     FROM admins WHERE username = ? LIMIT 1`,
    [norm],
  );

  // 2. Always run argon2.verify so the response time is the same whether
  //    the user exists or not (timing equalisation).
  const hashToVerify = admin ? admin.password_hash : DUMMY_HASH;
  const isValid = await argon2.verify(hashToVerify, password, ARGON2_OPTS);

  if (!admin || !isValid) {
    if (admin) {
      // Increment failed_attempts; lock account after MAX_FAILED_ATTEMPTS.
      const newAttempts = (admin.failed_attempts ?? 0) + 1;
      if (newAttempts >= MAX_FAILED_ATTEMPTS) {
        await pool.execute(
          `UPDATE admins
              SET failed_attempts = ?,
                  locked_until    = DATE_ADD(NOW(), INTERVAL ? MINUTE)
            WHERE id = ?`,
          [newAttempts, LOCKOUT_MINUTES, admin.id],
        );
        throw appError(
          `Account locked for ${LOCKOUT_MINUTES} minutes after too many failed attempts.`,
          429,
        );
      }
      await pool.execute(
        "UPDATE admins SET failed_attempts = ? WHERE id = ?",
        [newAttempts, admin.id],
      );
    }
    throw appError("Invalid username or password.", 401);
  }

  // 3. Check lockout — evaluated AFTER password verification to prevent a
  //    timing oracle on locked accounts (attacker shouldn't know if an
  //    account is locked without providing a correct password).
  if (admin.locked_until && new Date(admin.locked_until) > new Date()) {
    throw appError(
      `Account locked until ${admin.locked_until}. Try again later.`,
      429,
    );
  }

  // 4. Successful login — reset failure counter.
  await pool.execute(
    "UPDATE admins SET failed_attempts = 0, locked_until = NULL WHERE id = ?",
    [admin.id],
  );

  logger.info({ message: "admin:login", adminId: admin.id, username: norm });
  return admin;
};

/**
 * Regenerate the session (prevents session fixation), attach identity data,
 * persist to Redis, and rotate the CSRF token.
 *
 * MUST be called after a successful attemptLogin().
 */
export const createSession = (req, res, admin) =>
  new Promise((resolve, reject) => {
    req.session.regenerate((err) => {
      if (err) return reject(err);

      req.session.userId         = admin.id;
      req.session.username       = admin.username;
      req.session.role           = "admin";
      req.session.absoluteExpiry = Date.now() + ADMIN_SESSION_MAX_AGE_MS;

      req.session.save((saveErr) => {
        if (saveErr) return reject(saveErr);
        // Rotate CSRF token on the new session so pre-login tokens are invalid.
        rotateCsrf(req, res);
        resolve();
      });
    });
  });

/**
 * Destroy the session in Redis and clear both auth cookies from the browser.
 */
export const destroySession = async (req, res) => {
  await new Promise((resolve) => req.session.destroy(resolve));
  res.clearCookie("session_id", {
    secure:   isProd,
    httpOnly: true,
    sameSite: "lax",
    path:     "/",
  });
  res.clearCookie("csrf_token", {
    secure:   isProd,
    sameSite: isProd ? "none" : "lax",
    path:     "/",
    domain:   process.env.COOKIE_DOMAIN || undefined,
  });
};

/**
 * Create a new admin account.
 * Disabled in production via the /register route guard in adminRoutes.js.
 */
export const createAdmin = async (username, password) => {
  const norm = username.trim().toLowerCase();

  // Check for existing username before hashing (saves CPU on duplicate attempt)
  const [[existing]] = await pool.execute(
    "SELECT id FROM admins WHERE username = ? LIMIT 1",
    [norm],
  );
  if (existing) throw appError("Username already taken.", 409);

  const hash = await argon2.hash(password, ARGON2_OPTS);
  const [result] = await pool.execute(
    "INSERT INTO admins (username, password_hash) VALUES (?, ?)",
    [norm, hash],
  );

  logger.info({ message: "admin:created", id: result.insertId, username: norm });
  return { id: result.insertId, username: norm };
};

export const createFirstAdmin = async (username, password) => {
  const norm = username.trim().toLowerCase();
  const [[existing]] = await pool.execute(
    "SELECT id FROM admins LIMIT 1",
  );

  if (existing) {
    throw appError("An admin account already exists.", 409);
  }

  const hash = await argon2.hash(password, ARGON2_OPTS);
  const [result] = await pool.execute(
    "INSERT INTO admins (username, password_hash) VALUES (?, ?)",
    [norm, hash],
  );

  logger.info({ message: "admin:first-created", id: result.insertId, username: norm });
  return { id: result.insertId, username: norm };
};

/**
 * Fetch an admin row by primary key.
 * Used by the /me endpoint as a fallback if session data is insufficient.
 */
export const getAdminById = async (id) => {
  const [[admin]] = await pool.execute(
    "SELECT id, username FROM admins WHERE id = ? LIMIT 1",
    [id],
  );
  return admin ?? null;
};