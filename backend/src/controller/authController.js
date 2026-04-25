import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import pool from "../config/database.js";
import { validatePassword } from "../utils/validatePassword.js";


const SALT_ROUNDS = 12;
// Constants
const DUMMY_HASH =
  "$2b$12$IvbdQR.luulSlUtjh0ufcuoJP7Rua.A2Ge23wn9fVaN4FDrPgga2";

const USERNAME_RE = /^[a-zA-Z0-9_.-]{3,50}$/;
const COOKIE_NAME = "admin_token";

// ================= LOGIN =================
export const login = async (req, res, next) => {
  try {
    let { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({
        success: false,
        message: "Username and password are required",
      });
    }

    const usernameNormalized = username.trim().toLowerCase();

    const [rows] = await pool.execute(
      "SELECT id, username, password_hash FROM admins WHERE username = ? LIMIT 1",
      [usernameNormalized]
    );

    const admin = rows[0];

    const hashToCompare = admin ? admin.password_hash : DUMMY_HASH;
    const isPasswordValid = await bcrypt.compare(password, hashToCompare);

    if (!admin || !isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: "Invalid username or password",
      });
    }

    if (!process.env.JWT_SECRET) {
      throw new Error("JWT_SECRET is not configured");
    }

    const token = jwt.sign(
      { id: admin.id },
      process.env.JWT_SECRET,
      { expiresIn: "30m" }
    );

    const isProd = process.env.NODE_ENV === "production";

    res.cookie(COOKIE_NAME, token, {
      httpOnly: true,
      secure: isProd,
      sameSite: isProd ? "strict" : "lax", 
      path: "/",
      maxAge: 30 * 60 * 1000,
    });

    return res.status(200).json({
      success: true,
      message: "Login successful",
      admin: {
        id: admin.id,
        username: admin.username,
      },
    });

  } catch (error) {
    next(error);
  }
};

// ================= REGISTER =================
export const register = async (req, res, next) => {
  try {
    let { username, password } = req.body;

    // 1. Basic validation
    if (!username || !password) {
      return res.status(400).json({
        success: false,
        message: "Username and password are required",
      });
    }

    // 2. Username validation FIRST
    if (!USERNAME_RE.test(username)) {
      return res.status(400).json({
        success: false,
        message:
          "Username may only contain letters, numbers, underscores, dots, and hyphens (3–50 characters).",
      });
    }

    const usernameNormalized = username.trim().toLowerCase();

    // 3. Password validation
    const passwordErrors = validatePassword(password);

    if (passwordErrors.length > 0) {
      return res.status(400).json({
        success: false,
        message:
          "Password must contain:\n- " + passwordErrors.join("\n- "),
      });
    }

    // 4. Check existing user
    const [existing] = await pool.execute(
      "SELECT id FROM admins WHERE username = ? LIMIT 1",
      [usernameNormalized]
    );

    if (existing.length > 0) {
      return res.status(409).json({
        success: false,
        message: "Username already exists",
      });
    }

    // 5. Hash password
    const password_hash = await bcrypt.hash(password, SALT_ROUNDS);

    // 6. Insert user
    const [result] = await pool.execute(
      "INSERT INTO admins (username, password_hash) VALUES (?, ?)",
      [usernameNormalized, password_hash]
    );

    return res.status(201).json({
      success: true,
      message: "User registered successfully",
      admin: {
        id: result.insertId,
        username: usernameNormalized,
      },
    });

  } catch (error) {
    next(error);
  }
};

// ================= LOGOUT =================
export const logout = (req, res) => {
  res.clearCookie(COOKIE_NAME, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: process.env.NODE_ENV === "production" ? "strict" : "lax",
    path: "/",
  });

  return res.status(200).json({
    success: true,
    message: "Logged out successfully",
  });
};