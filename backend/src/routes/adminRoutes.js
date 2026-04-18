import express from 'express';
import { getCourts, createCourt, updateCourt, getAllSlots, createSlots, deleteSlot } from '../controller/courtController.js';
import verifyToken from '../middleware/auth.js';
import { register, login } from '../controller/authController.js';
import { approveBooking, completeBooking, getAllBookings, rejectBooking } from '../controller/bookingController.js';
const router = express.Router();

router.post("/register", register);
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

router.get('/me', verifyToken, (req, res) => {
    res.json({
        admin: {
            id: req.user.id,
            username: req.user.username,
        },
    });
});






export default router;