// src/routes/adminRoutes.js
import express from "express";
import { requireAuth } from "../middleware/requireAuth.js";
import { authLimiter } from "../middleware/rateLimiter.js";
import {
  validate,
  registerSchema,
  loginSchema,
  updateCourtSchema,
  slotTemplateSchema,
  toggleInstanceSchema,
  approveBookingSchema,
} from "../validators/index.js";

import { login, register, logout, me } from "../controllers/authController.js";
import { getDashboard } from "../controllers/dashboardController.js";
import {
  getAllBookings, getBooking,
  approveBooking, rejectBooking, unrejectBooking,
  unconfirmBooking, completeBooking,
} from "../controllers/bookingController.js";
import {
  getAllCourts, updateCourt, toggleCourtStatus,
} from "../controllers/courtController.js";
import {
  getAllSlots, deleteSlot,
  listTemplates, createTemplate, deleteTemplate, toggleSlotInstance,
} from "../controllers/slotController.js";
import {
  getNotifications,
  markNotificationRead,
  markAllNotificationsRead,
} from "../controllers/notificationController.js";

const router = express.Router();

// ── Auth (public) ─────────────────────────────────────────────
router.post(
  "/register",
  (req, res, next) => {
    if (process.env.NODE_ENV === "production") {
      return res.status(403).json({ success: false, message: "Registration disabled in production." });
    }
    next();
  },
  authLimiter, validate(registerSchema), register,
);
router.post("/login", authLimiter, validate(loginSchema), login);
router.post("/logout", requireAuth, logout);

// ── Protected ─────────────────────────────────────────────────
router.use(requireAuth);

router.get("/me", me);
router.get("/dashboard", getDashboard);

// ── Court ─────────────────────────────────────────────────────
router.get("/courts", getAllCourts);
router.patch("/courts/:id", validate(updateCourtSchema), updateCourt);
router.patch("/courts/:id/toggle-status", toggleCourtStatus);

// ── Slot templates & instances ────────────────────────────────
router.get("/slots/templates", listTemplates);
router.post("/slots/template", validate(slotTemplateSchema), createTemplate);
router.delete("/slots/template/:id", deleteTemplate);
router.patch("/slots/toggle", validate(toggleInstanceSchema), toggleSlotInstance);
router.get("/slots", getAllSlots);
router.delete("/slots/:id", deleteSlot);

// ── Bookings ──────────────────────────────────────────────────
router.get("/bookings",               getAllBookings);
router.get("/bookings/:id",           getBooking);
router.patch("/bookings/:id/approve", validate(approveBookingSchema), approveBooking);
router.patch("/bookings/:id/reject",  rejectBooking);
router.patch("/bookings/:id/unreject",  unrejectBooking);   // rejected  → pending
router.patch("/bookings/:id/unconfirm", unconfirmBooking);  // confirmed → pending
router.patch("/bookings/:id/complete",  completeBooking);   // confirmed → completed (manual)

// ── Notifications ─────────────────────────────────────────────
// NOTE: read-all must be defined BEFORE /:id/read so Express doesn't
// try to match "read-all" as a numeric :id.
router.get("/notifications",                getNotifications);
router.patch("/notifications/read-all",     markAllNotificationsRead);
router.patch("/notifications/:id/read",     markNotificationRead);

export default router;