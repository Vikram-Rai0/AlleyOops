// src/routes/publicRoutes.js
import express from "express";
import { createBooking }   from "../controllers/bookingController.js";
import { getActiveCourts } from "../controllers/courtController.js";
import { getPublicSlots }  from "../controllers/slotController.js";
import { validate, createBookingSchema } from "../validators/index.js";
import { bookingLimiter }  from "../middleware/rateLimiter.js";
import galleryRoutes        from "./gallery.js";

const router = express.Router();

// GET /api/csrf-init
// No-op endpoint whose only job is to trigger the attachCsrf middleware
// so the csrf_token cookie is set before the first POST fires from the frontend.
router.get("/csrf-init", (_req, res) => res.status(204).end());

// GET /api/courts
router.get("/courts", getActiveCourts);

// GET /api/slots
router.get("/slots", getPublicSlots);

// POST /api/bookings  (unauthenticated — public court booking)
router.post("/bookings", bookingLimiter, validate(createBookingSchema), createBooking);


router.use("/gallery", galleryRoutes);
export default router;