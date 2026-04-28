// src/routes/publicRoutes.js
import express from "express";
import { createBooking } from "../controllers/bookingController.js";
import { getActiveCourts } from "../controllers/courtController.js";
import { getAvailableSlots } from "../controllers/slotController.js";
import { validate, createBookingSchema } from "../validators/index.js";
import { bookingLimiter } from "../middleware/rateLimiter.js";

const router = express.Router();

// Anyone can browse courts and slots (for the public homepage / availability page)
router.get("/courts", getActiveCourts);
router.get("/slots", getAvailableSlots);

// Submit a booking request (rate limited)
router.post(
  "/bookings",
  bookingLimiter,
  validate(createBookingSchema),
  createBooking,
);

export default router;
