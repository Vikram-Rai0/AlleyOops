// src/routes/adminRoutes.js
import express from "express";
import crypto from "crypto";
import { requireAuth }   from "../middleware/requireAuth.js";
import { authLimiter }   from "../middleware/rateLimiter.js";
import adminGalleryRoutes from "./adminGallery.js";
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
  unconfirmBooking, completeBooking, markCashPaymentPaid,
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
  getUnreadCount,
  markNotificationRead,
  markAllNotificationsRead,
}                                                   from "../controllers/notificationController.js";
import { getVapidKey, subscribePush, unsubscribePush } from "../controllers/pushController.js";
const router = express.Router();

const requireBootstrapToken = (req, res, next) => {
  const configuredToken = process.env.ADMIN_BOOTSTRAP_TOKEN;
  const suppliedToken = req.headers["x-admin-bootstrap-token"];

  if (
    !configuredToken ||
    typeof suppliedToken !== "string" ||
    configuredToken.length !== suppliedToken.length
  ) {
    return res.status(403).json({
      success: false,
      message: "Admin registration is disabled.",
      data: null,
      error: "BOOTSTRAP_DISABLED",
    });
  }

  const configuredBuffer = Buffer.from(configuredToken);
  const suppliedBuffer = Buffer.from(suppliedToken);

  if (!crypto.timingSafeEqual(configuredBuffer, suppliedBuffer)) {
    return res.status(403).json({
      success: false,
      message: "Admin registration is disabled.",
      data: null,
      error: "BOOTSTRAP_DISABLED",
    });
  }

  next();
};

// ── Auth (public) ─────────────────────────────────────────────
router.post(
  "/register",
  (req, res, next) => {
    if (process.env.NODE_ENV === "production") {
      return requireBootstrapToken(req, res, next);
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
router.patch("/bookings/:id/mark-paid",  validateIntId,            markCashPaymentPaid);

// ── Notifications ─────────────────────────────────────────────
// ROUTE ORDER IS CRITICAL — all literal-segment routes must come before
// param routes so Express never tries to match a string like "unread-count"
// or "read-all" as a numeric :id.
//
//   GET  /notifications              → paginated list + unreadCount in payload
//   GET  /notifications/unread-count → lightweight badge count only
//   PATCH /notifications/read-all    → mark all read
//   PATCH /notifications/:id/read    → mark one read  (param route — last)
router.get("/notifications",                                       getNotifications);
router.get("/notifications/unread-count",                          getUnreadCount);
router.patch("/notifications/read-all",                            markAllNotificationsRead);
router.patch("/notifications/:id/read",  validateIntId,            markNotificationRead);

// ── Push Subscriptions ────────────────────────────────────────
router.get("/vapid-key",         getVapidKey);
router.post("/push-subscribe",   subscribePush);
router.delete("/push-subscribe", unsubscribePush);

router.use("/gallery", adminGalleryRoutes);
export default router;