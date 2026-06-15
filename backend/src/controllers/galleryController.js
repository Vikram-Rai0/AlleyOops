// server/src/controllers/galleryController.js
import { redisClient } from "../middleware/session.js";
import { uploadMedia, deleteMedia } from "../services/cloudinaryService.js";
import * as galleryService from "../services/galleryService.js";
import { sportUploadSchema, eventUploadSchema } from "../validators/gallerySchema.js";
import logger from "../utils/logger.js";

// ── Cache keys ────────────────────────────────────────────────
const sportCacheKey  = (category) => `gallery:sports:${category}`;
const eventsCacheKey = () => `gallery:events`;

const SPORT_TTL  = 10 * 60; // 10 min
const EVENTS_TTL =  5 * 60; //  5 min

// ── Helpers ───────────────────────────────────────────────────
const appError = (msg, code = 400) => {
  const e = new Error(msg);
  e.statusCode = code;
  e.isOperational = true;
  return e;
};

const ok = (res, data, status = 200) =>
  res.status(status).json({ success: true, data, error: null });

const fail = (res, message, status = 400) =>
  res.status(status).json({ success: false, message, data: null, error: "GALLERY_ERROR" });

// ── Public: GET sports media ──────────────────────────────────
export const getSportMedia = async (req, res, next) => {
  try {
    const { category } = req.query;
    const valid = ["basketball", "pickleball", "taekwondo"];
    if (!category || !valid.includes(category)) {
      return fail(res, `category must be one of: ${valid.join(", ")}`);
    }

    const cacheKey = sportCacheKey(category);
    const cached = await redisClient.get(cacheKey);
    if (cached) return ok(res, JSON.parse(cached));

    const media = await galleryService.getSportMedia(category);
    await redisClient.setEx(cacheKey, SPORT_TTL, JSON.stringify(media));

    return ok(res, media);
  } catch (err) {
    next(err);
  }
};

// ── Public: GET events media ──────────────────────────────────
export const getEventMedia = async (req, res, next) => {
  try {
    const cacheKey = eventsCacheKey();
    const cached = await redisClient.get(cacheKey);
    if (cached) return ok(res, JSON.parse(cached));

    const media = await galleryService.getActiveEventMedia();
    await redisClient.setEx(cacheKey, EVENTS_TTL, JSON.stringify(media));

    return ok(res, media);
  } catch (err) {
    next(err);
  }
};

// ── Admin: GET sports media (all, no expiry) ──────────────────
export const getAdminSportMedia = async (req, res, next) => {
  try {
    const { category } = req.query;
    const valid = ["basketball", "pickleball", "taekwondo"];
    if (!category || !valid.includes(category)) {
      return fail(res, `category must be one of: ${valid.join(", ")}`);
    }
    const media = await galleryService.getSportMediaAdmin(category);
    return ok(res, media);
  } catch (err) {
    next(err);
  }
};

// ── Admin: GET events media (all, including past) ─────────────
export const getAdminEventMedia = async (req, res, next) => {
  try {
    const media = await galleryService.getAllEventMedia();
    return ok(res, media);
  } catch (err) {
    next(err);
  }
};

// ── Admin: POST upload sport media ────────────────────────────
export const uploadSportMedia = async (req, res, next) => {
  let cloudinaryPublicId = null;
  let isVideo = false;

  try {
    // 1. Multer + magic bytes already ran — req.file is validated
    if (!req.file) return fail(res, "No file uploaded. Field name must be 'media'.");

    isVideo = req.file.mimetype.startsWith("video/");

    // 2. Per-type size check
    const limitMb = isVideo
      ? parseInt(process.env.MAX_VIDEO_SIZE_MB ?? "100")
      : parseInt(process.env.MAX_IMAGE_SIZE_MB ?? "10");
    const limitBytes = limitMb * 1024 * 1024;

    if (req.file.size > limitBytes) {
      return res.status(413).json({
        success: false,
        message: `File too large. ${isVideo ? "Videos" : "Images"} must be under ${limitMb} MB.`,
        data: null,
        error: "FILE_TOO_LARGE",
      });
    }

    // 3. Zod validation on body
    const parsed = sportUploadSchema.safeParse(req.body);
    if (!parsed.success) {
      return fail(res, parsed.error.errors[0].message);
    }
    const { category } = parsed.data;

    // 4. Upload to Cloudinary
    const uploaded = await uploadMedia(req.file.buffer, {
      folder: `gallery/${category}`,
      isVideo,
    });
    cloudinaryPublicId = uploaded.public_id;

    // 5. Duration check for videos
    if (isVideo) {
      const maxSeconds = parseInt(process.env.MAX_VIDEO_DURATION_SECONDS ?? "60");
      if (uploaded.duration_seconds > maxSeconds) {
        await deleteMedia(cloudinaryPublicId, "video");
        return res.status(422).json({
          success: false,
          message: `Video exceeds the ${maxSeconds}-second limit (uploaded: ${uploaded.duration_seconds}s).`,
          data: null,
          error: "VIDEO_TOO_LONG",
        });
      }
    }

    // 6. DB insert
    const id = await galleryService.insertSportMedia({
      category,
      media_type:           isVideo ? "video" : "image",
      cloudinary_public_id: uploaded.public_id,
      media_url:            uploaded.media_url,
      thumbnail_url:        uploaded.thumbnail_url,
      duration_seconds:     uploaded.duration_seconds,
      admin_id:             req.user.id,
    });

    // 7. Invalidate cache
    await redisClient.del(sportCacheKey(category));

    logger.info({ message: "gallery:sport:uploaded", id, category, media_type: isVideo ? "video" : "image" });

    return ok(
      res,
      { id, media_url: uploaded.media_url, thumbnail_url: uploaded.thumbnail_url, media_type: isVideo ? "video" : "image" },
      201,
    );
  } catch (err) {
    // Rollback Cloudinary asset on any error after upload
    if (cloudinaryPublicId) {
      await deleteMedia(cloudinaryPublicId, isVideo ? "video" : "image");
    }
    next(err);
  }
};

// ── Admin: POST upload event media ────────────────────────────
export const uploadEventMedia = async (req, res, next) => {
  let cloudinaryPublicId = null;
  let isVideo = false;

  try {
    if (!req.file) return fail(res, "No file uploaded. Field name must be 'media'.");

    isVideo = req.file.mimetype.startsWith("video/");

    // Per-type size check
    const limitMb = isVideo
      ? parseInt(process.env.MAX_VIDEO_SIZE_MB ?? "100")
      : parseInt(process.env.MAX_IMAGE_SIZE_MB ?? "10");
    const limitBytes = limitMb * 1024 * 1024;

    if (req.file.size > limitBytes) {
      return res.status(413).json({
        success: false,
        message: `File too large. ${isVideo ? "Videos" : "Images"} must be under ${limitMb} MB.`,
        data: null,
        error: "FILE_TOO_LARGE",
      });
    }

    // Zod validation — event_at must be a future ISO datetime
    const parsed = eventUploadSchema.safeParse(req.body);
    if (!parsed.success) {
      return fail(res, parsed.error.errors[0].message);
    }
    const { event_at } = parsed.data;

    // Upload to Cloudinary
    const uploaded = await uploadMedia(req.file.buffer, {
      folder: "gallery/events",
      isVideo,
    });
    cloudinaryPublicId = uploaded.public_id;

    // Duration check
    if (isVideo) {
      const maxSeconds = parseInt(process.env.MAX_VIDEO_DURATION_SECONDS ?? "60");
      if (uploaded.duration_seconds > maxSeconds) {
        await deleteMedia(cloudinaryPublicId, "video");
        return res.status(422).json({
          success: false,
          message: `Video exceeds the ${maxSeconds}-second limit (uploaded: ${uploaded.duration_seconds}s).`,
          data: null,
          error: "VIDEO_TOO_LONG",
        });
      }
    }

    // DB insert — store event_at as UTC (MySQL DATETIME)
    const id = await galleryService.insertEventMedia({
      media_type:           isVideo ? "video" : "image",
      cloudinary_public_id: uploaded.public_id,
      media_url:            uploaded.media_url,
      thumbnail_url:        uploaded.thumbnail_url,
      duration_seconds:     uploaded.duration_seconds,
      event_at:             new Date(event_at).toISOString().slice(0, 19).replace("T", " "),
      admin_id:             req.user.id,
    });

    await redisClient.del(eventsCacheKey());

    logger.info({ message: "gallery:event:uploaded", id, event_at, media_type: isVideo ? "video" : "image" });

    return ok(
      res,
      { id, media_url: uploaded.media_url, thumbnail_url: uploaded.thumbnail_url, media_type: isVideo ? "video" : "image", event_at },
      201,
    );
  } catch (err) {
    if (cloudinaryPublicId) {
      await deleteMedia(cloudinaryPublicId, isVideo ? "video" : "image");
    }
    next(err);
  }
};

// ── Admin: DELETE sport media ─────────────────────────────────
export const deleteSportMedia = async (req, res, next) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (!id || id < 1) return fail(res, "Invalid ID.");

    const row = await galleryService.getSportMediaById(id);
    if (!row) return fail(res, "Media not found.", 404);

    // Delete from Cloudinary first
    await deleteMedia(row.cloudinary_public_id, row.media_type);

    // Then delete from DB
    await galleryService.deleteSportMedia(id);

    // Invalidate all sport category caches (we don't know the category from the ID alone
    // without an extra query, so invalidate all three — cheap operation)
    await Promise.all([
      redisClient.del(sportCacheKey("basketball")),
      redisClient.del(sportCacheKey("pickleball")),
      redisClient.del(sportCacheKey("taekwondo")),
    ]);

    logger.info({ message: "gallery:sport:deleted", id });
    return ok(res, { id });
  } catch (err) {
    next(err);
  }
};

// ── Admin: DELETE event media ─────────────────────────────────
export const deleteEventMedia = async (req, res, next) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (!id || id < 1) return fail(res, "Invalid ID.");

    const row = await galleryService.getEventMediaById(id);
    if (!row) return fail(res, "Media not found.", 404);

    await deleteMedia(row.cloudinary_public_id, row.media_type);
    await galleryService.deleteEventMedia(id);
    await redisClient.del(eventsCacheKey());

    logger.info({ message: "gallery:event:deleted", id });
    return ok(res, { id });
  } catch (err) {
    next(err);
  }
};