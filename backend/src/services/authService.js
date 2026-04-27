// src/services/authService.js
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import pool from "../config/database.js";

const SALT_ROUNDS = 12;
const DUMMY_HASH  = "$2b$12$IvbdQR.luulSlUtjh0ufcuoJP7Rua.A2Ge23wn9fVaN4FDrPgga2";
const COOKIE_NAME = "admin_token";

/** Returns the cookie options appropriate for the current environment. */
export const cookieOptions = () => {
  const isProd = process.env.NODE_ENV === "production";
  return {
    httpOnly: true,
    secure:   isProd,
    sameSite: isProd ? "strict" : "lax",
    path:     "/",
    maxAge:   30 * 60 * 1000, // 30 minutes
  };
};

export { COOKIE_NAME };

/** Attempt login; returns { admin } or throws. */
export const attemptLogin = async (username, password) => {
  const usernameNorm = username.trim().toLowerCase();

  const [rows] = await pool.execute(
    "SELECT id, username, password_hash FROM admins WHERE username = ? LIMIT 1",
    [usernameNorm]
  );
  const admin = rows[0];

  // Always run bcrypt to prevent timing attacks
  const hashToCompare = admin ? admin.password_hash : DUMMY_HASH;
  const valid = await bcrypt.compare(password, hashToCompare);

  if (!admin || !valid) {
    const err = new Error("Invalid username or password.");
    err.statusCode = 401;
    err.isOperational = true;
    throw err;
  }

  return admin;
};

/** Sign and return a JWT. */
export const signToken = (adminId) => {
  if (!process.env.JWT_SECRET) throw new Error("JWT_SECRET is not configured.");
  return jwt.sign({ id: adminId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || "30m",
  });
};

/** Register a new admin; returns the created admin. */
export const createAdmin = async (username, password) => {
  const usernameNorm = username.trim().toLowerCase();

  const [existing] = await pool.execute(
    "SELECT id FROM admins WHERE username = ? LIMIT 1",
    [usernameNorm]
  );
  if (existing.length > 0) {
    const err = new Error("Username already exists.");
    err.statusCode = 409;
    err.isOperational = true;
    throw err;
  }

  const hash = await bcrypt.hash(password, SALT_ROUNDS);
  const [result] = await pool.execute(
    "INSERT INTO admins (username, password_hash) VALUES (?, ?)",
    [usernameNorm, hash]
  );

  return { id: result.insertId, username: usernameNorm };
};

/** Fetch an admin by id (used by /me). */
export const getAdminById = async (id) => {
  const [rows] = await pool.execute(
    "SELECT id, username FROM admins WHERE id = ? LIMIT 1",
    [id]
  );
  return rows[0] || null;
};
