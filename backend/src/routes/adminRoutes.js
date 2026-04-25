import express from 'express';
import { getCourts, createCourt, updateCourt, getAllSlots, createSlots, deleteSlot } from '../controller/courtController.js';
import verifyToken from '../middleware/auth.js';
import { register, login } from '../controller/authController.js';
import pool from '../config/database.js';
import { approveBooking, completeBooking, getAllBookings, rejectBooking } from '../controller/bookingController.js';
const router = express.Router();


//One-time setup flag in env
router.post('/register', (req, res, next) => {
    if (process.env.ALLOW_REGISTRATION !== 'true') {
        return res.status(403).json({ message: 'Registration is disabled.' });
    }
    next();
}, register);
router.post("/login", login);
// Courts (token required)
router.post('/courts', verifyToken, createCourt)
router.get('/courts', verifyToken, getCourts);
router.patch('/courts/:id', verifyToken, updateCourt);

// time slots
router.post('/slots', verifyToken, createSlots);
router.get('/slots', verifyToken, getAllSlots);
router.delete('/slots/:id', verifyToken, deleteSlot);

router.get('/bookings', verifyToken, getAllBookings);
router.patch('/bookings/:id/approve', verifyToken, approveBooking)
router.patch('/bookings/:id/reject', verifyToken, rejectBooking)
router.patch('/bookings/:id/complete', verifyToken, completeBooking)

router.get('/me', verifyToken, async (req, res, next) => {
    try {
        const [rows] = await pool.execute(
            "SELECT id, username FROM admins WHERE id = ?",
            [req.user.id]
        );

        const admin = rows[0];

        if (!admin) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        res.json({ admin });

    } catch (err) {
        next(err);
    }
});






export default router;