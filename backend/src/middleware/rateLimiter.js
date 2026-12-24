import crypto from "node:crypto";
import rateLimit, { ipKeyGenerator } from "express-rate-limit";
import RedisStore from "rate-limit-redis";
import { redisClient } from "./session.js";
import { normalizeCustomerPhone } from "../utils/customerPhone.js";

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

// Admin auth limiter — 10 attempts per 15 min keyed on IP + username
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  store: makeStore("rl:login:"),
  keyGenerator: (req) => `${ipKeyGenerator(req)}:${(req.body?.username || "unknown").toLowerCase()}`,
  handler: (_req, res) =>
    res.status(429).json({
      success: false,
      message: "Too many login attempts. Try again in 15 minutes.",
      data: null,
      error: "RATE_LIMIT",
    }),
});

const phoneRateKey = (phone) =>
  crypto
    .createHmac("sha256", process.env.SESSION_SECRET_CURRENT)
    .update(phone)
    .digest("hex");

const customerPhoneRateKey = (req) => {
  const phone = normalizeCustomerPhone(req.body?.phone);
  return `${ipKeyGenerator(req.ip)}:${phoneRateKey(
    phone || "invalid-phone",
  )}`;
};

export const customerOtpRequestLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 3,
  standardHeaders: true,
  legacyHeaders: false,
  store: makeStore("rl:customer-otp-request:"),
  keyGenerator: customerPhoneRateKey,
  message: {
    success: false,
    message: "Too many verification codes requested. Try again later.",
    data: null,
    error: "RATE_LIMIT",
  },
});

export const customerOtpIpLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  store: makeStore("rl:customer-otp-ip:"),
  keyGenerator: (req) => ipKeyGenerator(req.ip),
  message: {
    success: false,
    message: "Too many verification requests. Try again later.",
    data: null,
    error: "RATE_LIMIT",
  },
});

export const customerOtpVerifyLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  store: makeStore("rl:customer-otp-verify:"),
  keyGenerator: customerPhoneRateKey,
  message: {
    success: false,
    message: "Too many verification attempts. Try again later.",
    data: null,
    error: "RATE_LIMIT",
  },
});

export const customerOtpVerifyIpLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  store: makeStore("rl:customer-otp-verify-ip:"),
  keyGenerator: (req) => ipKeyGenerator(req.ip),
  message: {
    success: false,
    message: "Too many verification attempts. Try again later.",
    data: null,
    error: "RATE_LIMIT",
  },
});

// Public booking submissions — 5 per hour keyed on phone number, fallback to IP
export const bookingLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  store: makeStore("rl:booking:"),
  keyGenerator: (req) => {
    const phone = normalizeCustomerPhone(req.body?.phone);
    return phone
      ? `phone:${phoneRateKey(phone)}`
      : `ip:${ipKeyGenerator(req.ip)}`;
  },
  handler: (req, res) => {
    const retryAfter = Math.ceil(req.rateLimit.resetTime / 1000 - Date.now() / 1000);
    res.status(429).json({
      success: false,
      message: `Too many booking requests. Try again in ${Math.ceil(retryAfter / 60)} minute(s).`,
      data: null,
      error: "RATE_LIMIT",
    });
  },
});