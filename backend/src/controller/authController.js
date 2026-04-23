import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import pool from "../config/database.js";

export const login = async (req, res, next) => {
    try {
        const { username, password } = req.body;

        // Basic validation
        if (!username || !password) {
            return res.status(400).json({
                success: false,
                message: "Username and password are required",
            });
        }

        // Fetch admin using prepared statement
        const [rows] = await pool.execute(
            "SELECT id, username, password_hash FROM admins WHERE username = ? LIMIT 1",
            [username]
        );

        const admin = rows[0];

        // Prevent user enumeration (always run bcrypt compare)
        let isPasswordValid = false;

        if (admin) {
            isPasswordValid = await bcrypt.compare(password, admin.password_hash);
        } else {
            // Fake compare to prevent timing attack
            await bcrypt.compare(password, "$2a$10$dummyhashdummyhashdummyhashdu");
        }

        if (!admin || !isPasswordValid) {
            return res.status(401).json({
                success: false,
                message: "Invalid username or password",
            });
        }

        // Ensure JWT secret exists
        if (!process.env.JWT_SECRET) {
            throw new Error("JWT_SECRET is not configured");
        }

        // Create token
        const token = jwt.sign(
            { id: admin.id, username: admin.username },
            process.env.JWT_SECRET,
            { expiresIn: "24h" }
        );

        // Send token in HTTP-only cookie (SECURE)

        res.cookie("admin_token", token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: process.env.NODE_ENV === 'production' ? 'strict' : 'lax',
            maxAge: 30 * 60 * 1000, // 30 min, not 24h
            path: '/',
        });

        // Return ONLY non-sensitive data
        return res.status(200).json({
            success: true,
            message: 'Login successful',
            admin: { id: admin.id, username: admin.username },
            // NO token field
        });


    } catch (error) {
        next(error);
    }
};


export const register = async (req, res, next) => {
    try {
        const { username, password } = req.body;

        // 1. Validation
        if (!username || !password) {
            return res.status(400).json({
                success: false,
                message: "Username and password are required",
            });
        }

        if (password.length < 6) {
            return res.status(400).json({
                success: false,
                message: "Password must be at least 6 characters",
            });
        }

        // 2. Check if user already exists
        const [existing] = await pool.execute(
            "SELECT id FROM admins WHERE username = ? LIMIT 1",
            [username]
        );

        if (existing.length > 0) {
            return res.status(409).json({
                success: false,
                message: "Username already exists",
            });
        }

        // 3. Hash password
        const salt = await bcrypt.genSalt(10);
        const password_hash = await bcrypt.hash(password, salt);

        // 4. Insert user
        const [result] = await pool.execute(
            "INSERT INTO admins (username, password_hash) VALUES (?, ?)",
            [username.trim(), password_hash]
        );

        return res.status(201).json({
            success: true,
            message: "User registered successfully",
            admin: {
                id: result.insertId,
                username,
            },
        });

    } catch (error) {
        next(error);
    }
};