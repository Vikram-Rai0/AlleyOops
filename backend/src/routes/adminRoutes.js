import express from 'express';
import { getAllBookings } from "../controller/bookingController.js";
import { getCourts, getSlots, createCourt, updateCourt } from '../controller/courtController.js';
import verifyToken from '../middleware/auth.js';
import { register, login } from '../controller/authController.js';
import { getSlots, createSlots, deleteSlot } from '../controller/courtController.js';
const router = express.Router();

router.post("/register", register);
router.post("/login", login);

// Courts (token required)
router.post('/courts', verifyToken, createCourt)
router.get('/courts', verifyToken, getCourts);
router.patch('/courts/:id', verifyToken, updateCourt);

// time slots
router.post('/slots', verifyToken, createSlots);
router.get('/slots', verifyToken, getSlots);
router.delete('/slots/:id', verifyToken, deleteSlot);






export default router;