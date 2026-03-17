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
        res.cookie("token", token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "strict",
            maxAge: 24 * 60 * 60 * 1000, // 24h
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