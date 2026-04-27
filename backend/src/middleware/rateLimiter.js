// src/middleware/rateLimiter.js
import rateLimit from "express-rate-limit";

const makeHandler = (windowMs, max, message) =>
  rateLimit({
    windowMs,
    max,
    standardHeaders: true,
    legacyHeaders:   false,
    message: { success: false, message, data: null, error: "RATE_LIMIT" },
  });

// Strict: login / register
export const authLimiter = makeHandler(
  15 * 60 * 1000, // 15 min
  10,
  "Too many attempts. Try again in 15 minutes."
);

// General API limiter
export const apiLimiter = makeHandler(
  60 * 1000, // 1 min
  120,
  "Too many requests. Slow down."
);

// Public booking submissions
export const bookingLimiter = makeHandler(
  60 * 60 * 1000, // 1 hour
  20,
  "Too many booking requests from this IP. Try again later."
);
