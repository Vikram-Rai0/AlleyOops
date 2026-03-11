//Handle admin login logic

import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import pool from '../config/database';

export const login = async (req, res, next) => {
    try {
        const { username, password } = req.body;

        if (!username || !password) {
            return res.status(400).json({ message: "username and password required!!" });
        }

        const [rows] = await pool.query(
            'SELECT * FROM admins WHERE username = ?',
            [username]
        );

        const admin = rows[0];

        //Check if admin exists
        if (!admin) {
            return res.status(401).json({ message: 'Invalid username or password.' });
        }

        //Compare the provided password with the hashed password in DB
        const isPasswordValid = await bcrypt.compare(password, admin.password_hash);

        if (!isPasswordValid) {
            return res.status(401).json({ message: 'Invaled usewrname or password.' });
        }

        // Create a JWT token that expries in 24 hours
        const token = jwt.sign(
            { id: admin.id, username: admin.username },
            process.env.JWT_SECRET,
            { expiresIn: '24h' }
        );

        res.json({
            succrss: true,
            message: 'Login successful.',
            token,
            admin: { id: admin.id, username: admin.username },
        });

    } catch (error) {
        next(error); // pass error to error Handler middleware
    }

};