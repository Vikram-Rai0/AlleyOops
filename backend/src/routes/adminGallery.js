// server/src/routes/adminGallery.js
// Admin gallery routes — all protected by requireAuth (applied in app.js).
import express from "express";
import rateLimit from "express-rate-limit";
import RedisStore from "rate-limit-redis";
import { redisClient } from "../middleware/session.js";
import { galleryUploadMiddleware, validateMagicBytes } from "../middleware/galleryUpload.js";
import {
  uploadSportMedia,
  uploadEventMedia,
  deleteSportMedia,
  deleteEventMedia,
  getAdminSportMedia,
  getAdminEventMedia,
} from "../controllers/galleryController.js";

// ── Upload rate limiter ───────────────────────────────────────
// 20 uploads/hour (images + videos combined) per session/IP.
const galleryUploadLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  store: new RedisStore({
    sendCommand: (...args) => redisClient.sendCommand(args),
    prefix: "rl:gallery:",
  }),
  message: {
    success: false,
    message: "Upload limit reached (20/hour). Try again later.",
    data: null,
    error: "RATE_LIMIT",
  },
});

const router = express.Router();

// ── Sports ────────────────────────────────────────────────────
// GET  /api/admin/gallery/sports?category=basketball
router.get("/sports", getAdminSportMedia);

// POST /api/admin/gallery/sports
router.post(
  "/sports",
  galleryUploadLimiter,
  galleryUploadMiddleware,
  validateMagicBytes,
  uploadSportMedia,
);

// DELETE /api/admin/gallery/sports/:id
router.delete("/sports/:id", deleteSportMedia);

// ── Events ────────────────────────────────────────────────────
// GET  /api/admin/gallery/events
router.get("/events", getAdminEventMedia);

// POST /api/admin/gallery/events
router.post(
  "/events",
  galleryUploadLimiter,
  galleryUploadMiddleware,
  validateMagicBytes,
  uploadEventMedia,
);

// DELETE /api/admin/gallery/events/:id
router.delete("/events/:id", deleteEventMedia);

export default router;