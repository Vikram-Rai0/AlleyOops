// server/src/routes/gallery.js
// Public gallery routes — no authentication required.
import express from "express";
import { getSportMedia, getEventMedia } from "../controllers/galleryController.js";

const router = express.Router();

// GET /api/gallery/sports?category=basketball
router.get("/sports", getSportMedia);

// GET /api/gallery/events
router.get("/events", getEventMedia);

export default router;