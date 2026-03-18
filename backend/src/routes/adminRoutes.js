import express from 'express';
import { getAllBookings } from "../controller/bookingController.js";
import { getCourts, getSlots, createCourt, updateCourt } from '../controller/courtController.js';
import verifyToken from '../middleware/auth.js';
import { register, login } from '../controller/authController.js';
const router = express.Router();

// Courts (token required)
router.post('/courts', verifyToken, createCourt)
router.get('/courts', verifyToken, getCourts);
router.patch('/courts/:id',verifyToken,updateCourt);

router.post("/register", register);
router.post("/login", login);



export default router;