// src/middleware/rateLimiter.js
// All limiters backed by Redis — survive restarts, work across instances.
import rateLimit, { ipKeyGenerator } from "express-rate-limit";
import RedisStore from "rate-limit-redis";
import { redisClient } from "./session.js";   // reuse the same Redis client

const makeStore = (prefix) =>
  new RedisStore({ sendCommand: (...args) => redisClient.sendCommand(args), prefix });

// General API limiter — 100 req/min per IP
export const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  store: makeStore("rl:api:"),
  message: { success: false, message: "Too many requests. Slow down.", data: null, error: "RATE_LIMIT" },
});

// Login limiter — 5 attempts per 15 min keyed on IP + email
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  store: makeStore("rl:login:"),
  keyGenerator: (req) => `${ipKeyGenerator(req)}:${(req.body?.username || "unknown").toLowerCase()}`,
  handler: (req, res) =>
    res.status(429).json({
      success: false,
      message: "Too many login attempts. Try again in 15 minutes.",
      data: null,
      error: "RATE_LIMIT",
    }),
});

// Public booking submissions — 10 per hour per IP
export const bookingLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  store: makeStore("rl:booking:"),
  message: { success: false, message: "Too many booking requests. Try again later.", data: null, error: "RATE_LIMIT" },
});