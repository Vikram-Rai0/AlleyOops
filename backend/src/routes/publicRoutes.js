// src/routes/publicRoutes.js
import express from "express";
import {
  createBooking,
  getPublicBookingStatus,
} from "../controllers/bookingController.js";
import { getActiveCourts } from "../controllers/courtController.js";
import { getPublicSlots }  from "../controllers/slotController.js";
import { esewaCallback, verifyEsewaPayment } from "../controllers/paymentController.js";
import {
  me as customerMe,
  logout as customerLogout,
  requestOtp,
  verifyOtp,
} from "../controllers/customerAuthController.js";
import { requireCustomer } from "../middleware/requireCustomer.js";
import {
  validate,
  createBookingSchema,
  esewaVerifySchema,
  customerOtpRequestSchema,
  customerOtpVerifySchema,
} from "../validators/index.js";
import {
  bookingLimiter,
  customerOtpIpLimiter,
  customerOtpRequestLimiter,
  customerOtpVerifyIpLimiter,
  customerOtpVerifyLimiter,
} from "../middleware/rateLimiter.js";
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

router.get("/customer/me", customerMe);
router.post(
  "/customer/otp",
  customerOtpIpLimiter,
  customerOtpRequestLimiter,
  validate(customerOtpRequestSchema),
  requestOtp,
);
router.post(
  "/customer/verify",
  customerOtpVerifyIpLimiter,
  customerOtpVerifyLimiter,
  validate(customerOtpVerifySchema),
  verifyOtp,
);
router.post("/customer/logout", requireCustomer, customerLogout);

// Public status lookup for the booking confirmation screen.
router.get("/bookings/:id/status", getPublicBookingStatus);

router.post(
  "/bookings",
  bookingLimiter,
  validate(createBookingSchema),
  createBooking,
);

// eSewa redirects here after payment. Transaction status is checked server-side.
router.get("/payments/esewa/callback", esewaCallback);
router.post(
  "/payments/esewa/verify",
  validate(esewaVerifySchema),
  verifyEsewaPayment,
);

router.use("/gallery", galleryRoutes);
export default router;