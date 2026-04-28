// src/routes/adminRoutes.js
import express from "express";
import verifyToken from "../middleware/auth.js";
import { authLimiter } from "../middleware/rateLimiter.js";
import { validate, registerSchema, loginSchema, createCourtSchema, updateCourtSchema, createSlotSchema, approveBookingSchema } from "../validators/index.js";

import { login, register, logout, me } from "../controllers/authController.js";
import { getDashboard }                from "../controllers/dashboardController.js";
import { getAllBookings, getBooking, approveBooking, rejectBooking, completeBooking } from "../controllers/bookingController.js";
import { getAllCourts, createCourt, updateCourt, toggleCourtStatus } from "../controllers/courtController.js";
import { getAllSlots, createSlot, deleteSlot } from "../controllers/slotController.js";

const router = express.Router();

// ── Auth (public admin endpoints) ─────────────────────────────────────────────
router.post(
  "/register",
  (req, res, next) => {
    if (process.env.ALLOW_REGISTRATION !== "true")
      return res.status(403).json({
        success: false,
        message: "Registration is disabled. Set ALLOW_REGISTRATION=true to enable.",
        data: null,
        error: "REGISTRATION_DISABLED",
      });
    next();
  },
  authLimiter,
  validate(registerSchema),
  register
);

router.post("/login",  authLimiter, validate(loginSchema), login);
router.post("/logout", logout);

// ── All routes below require a valid JWT cookie ───────────────────────────────
router.use(verifyToken);

// Dashboard
router.get("/dashboard", getDashboard);

// Current admin profile
router.get("/me", me);

// Courts
router.get   ("/courts",                     getAllCourts);
router.post  ("/courts",                     validate(createCourtSchema), createCourt);
router.patch ("/courts/:id",                 validate(updateCourtSchema), updateCourt);
router.patch ("/courts/:id/toggle-status",   toggleCourtStatus);

// Time Slots
router.get   ("/slots",    getAllSlots);
router.post  ("/slots",    validate(createSlotSchema), createSlot);
router.delete("/slots/:id",deleteSlot);

// Bookings
router.get   ("/bookings",                   getAllBookings);
router.get   ("/bookings/:id",               getBooking);
router.patch ("/bookings/:id/approve",       validate(approveBookingSchema), approveBooking);
router.patch ("/bookings/:id/reject",        rejectBooking);
router.patch ("/bookings/:id/complete",      completeBooking);

export default router;
