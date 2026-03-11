//These routes are opn to rvery on  - no login needed
import express from 'express';
import { createBooking } from '../controller/bookingController.js';
const router = express.Router();

//Anyone can submit a booking request
router.post('/createBookings', createBooking);

export default router;