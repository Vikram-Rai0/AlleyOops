import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import pool from "../config/database.js";

// Valid dummy hash (for timing attack protection)
const DUMMY_HASH =
    "$2a$10$7EqJtq98hPqEX7fNZaFWoOeQe6Z9erjRzCQXDpUe1koRaSPoaqe7e"; // "password"

// ================= LOGIN =================
export const login = async (req, res, next) => {
    try {
        let { username, password } = req.body;

        // 1. Validation
        if (!username || !password) {
            return res.status(400).json({
                success: false,
                message: "Username and password are required",
            });
        }

        // 2. Normalize username
        const usernameTrimmed = username.trim().toLowerCase();

        // 3. Fetch user (case-insensitive)
        const [rows] = await pool.execute(
            "SELECT id, username, password_hash FROM admins WHERE LOWER(username) = LOWER(?) LIMIT 1",
            [usernameTrimmed]
        );

        const admin = rows[0];

        // 4. Prevent timing attacks
        let isPasswordValid = false;

        if (admin) {
            isPasswordValid = await bcrypt.compare(password, admin.password_hash);
        } else {
            await bcrypt.compare(password, DUMMY_HASH);
        }

        if (!admin || !isPasswordValid) {
            return res.status(401).json({
                success: false,
                message: "Invalid username or password",
            });
        }

        // 5. Ensure JWT secret exists
        if (!process.env.JWT_SECRET) {
            throw new Error("JWT_SECRET is not configured");
        }

        // 6. Create token (minimal payload)
        const token = jwt.sign(
            { id: admin.id },
            process.env.JWT_SECRET,
            { expiresIn: "30m" }
        );

        // 7. Set secure cookie
        // ✅ FIX — environment-driven, works correctly in both dev and prod
        const isProd = process.env.NODE_ENV === "production";

        res.cookie("admin_token", token, {
            httpOnly: true,
            secure: isProd,          // HTTPS only in production
            sameSite: "strict",      // stronger protection (recommended)
            path: "/",
            maxAge: 30 * 60 * 1000,  // 30 min
        });

        // 8. Response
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
import { validatePassword } from "../utils/validatePassword.js"; // adjust path if needed

export const register = async (req, res, next) => {
  try {
    const { username, password } = req.body;

    // Basic validation
    if (!username || !password) {
      return res.status(400).json({
        success: false,
        message: "Username and password are required",
      });
    }

    // Normalize username
    const usernameNormalized = username.trim().toLowerCase();

    // Password validation (FIXED PART)
    const passwordErrors = validatePassword(password);

    if (passwordErrors.length > 0) {
      return res.status(400).json({
        success: false,
        message:
          "Password must contain:\n- " + passwordErrors.join("\n- "),
      });
    }

    // Check existing user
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

    // Hash password
    const salt = await bcrypt.genSalt(12);
    const password_hash = await bcrypt.hash(password, salt);

    // Insert user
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
    res.clearCookie("admin_token", {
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