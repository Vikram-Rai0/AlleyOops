// src/routes/adminRoutes.js
import express from "express";
import { requireAuth }   from "../middleware/requireAuth.js";
import { authLimiter }   from "../middleware/rateLimiter.js";
import {
  validate,
  validateIntId,
  registerSchema,
  loginSchema,
  updateCourtSchema,
  slotTemplateSchema,
  toggleInstanceSchema,
  approveBookingSchema,
} from "../validators/index.js";

import { login, register, logout, me }             from "../controllers/authController.js";
import { getDashboard }                             from "../controllers/dashboardController.js";
import {
  getAllBookings, getBooking,
  approveBooking, rejectBooking, unrejectBooking,
  unconfirmBooking, completeBooking,
}                                                   from "../controllers/bookingController.js";
import {
  getAllCourts, updateCourt, toggleCourtStatus,
}                                                   from "../controllers/courtController.js";
import {
  getAllSlots, deleteSlot,
  listTemplates, createTemplate, deleteTemplate, toggleSlotInstance,
}                                                   from "../controllers/slotController.js";
import {
  getNotifications,
  markNotificationRead,
  markAllNotificationsRead,
}                                                   from "../controllers/notificationController.js";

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
router.post("/login",  authLimiter, validate(loginSchema), login);
router.post("/logout", requireAuth, logout);

// ── Protected ──────────────────────────────────────────────────
router.use(requireAuth);

router.get("/me",        me);
router.get("/dashboard", getDashboard);

// ── Courts ────────────────────────────────────────────────────
router.get("/courts",                                              getAllCourts);
router.patch("/courts/:id",              validateIntId, validate(updateCourtSchema), updateCourt);
router.patch("/courts/:id/toggle-status", validateIntId,          toggleCourtStatus);

// ── Slot templates & instances ────────────────────────────────
// NOTE: /slots/templates and /slots/template/:id must be defined BEFORE
// /slots/:id so Express does not interpret "templates" or "template" as an :id.
router.get("/slots/templates",                                     listTemplates);
router.post("/slots/template",           validate(slotTemplateSchema), createTemplate);
router.delete("/slots/template/:id",     validateIntId,            deleteTemplate);
router.patch("/slots/toggle",            validate(toggleInstanceSchema), toggleSlotInstance);
router.get("/slots",                                               getAllSlots);
router.delete("/slots/:id",              validateIntId,            deleteSlot);

// ── Bookings ──────────────────────────────────────────────────
router.get("/bookings",                                            getAllBookings);
router.get("/bookings/:id",              validateIntId,            getBooking);
router.patch("/bookings/:id/approve",    validateIntId, validate(approveBookingSchema), approveBooking);
router.patch("/bookings/:id/reject",     validateIntId,            rejectBooking);
router.patch("/bookings/:id/unreject",   validateIntId,            unrejectBooking);
router.patch("/bookings/:id/unconfirm",  validateIntId,            unconfirmBooking);
router.patch("/bookings/:id/complete",   validateIntId,            completeBooking);

// ── Notifications ─────────────────────────────────────────────
// NOTE: read-all must be defined BEFORE /:id/read so Express does not
// try to match the literal string "read-all" as a numeric :id.
router.get("/notifications",                                       getNotifications);
router.patch("/notifications/read-all",                            markAllNotificationsRead);
router.patch("/notifications/:id/read",  validateIntId,            markNotificationRead);

export default router;