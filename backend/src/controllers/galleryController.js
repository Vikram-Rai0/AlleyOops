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

// #region agent log
const logGalleryStep = (location, message, data = {}, hypothesisId = "B") => {
  fetch("http://127.0.0.1:7587/ingest/a6f71869-b30e-4b23-aaca-aaebbb42c646", {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Debug-Session-Id": "28de4b" },
    body: JSON.stringify({
      sessionId: "28de4b",
      location,
      message,
      data,
      timestamp: Date.now(),
      hypothesisId,
    }),
  }).catch(() => {});
};
// #endregion

// ── Helpers ───────────────────────────────────────────────────
const ok = (res, data, status = 200) =>
  res.status(status).json({ success: true, data, error: null });

const fail = (res, message, status = 400) =>
  res.status(status).json({ success: false, message, data: null, error: "GALLERY_ERROR" });

/**
 * Checks file size against per-type env limits.
 * Returns true if within limits; writes a 413 and returns false if not.
 */
function enforceSizeLimit(res, file) {
  const isVideo    = file.mimetype.startsWith("video/");
  const limitMb    = parseInt(process.env[isVideo ? "MAX_VIDEO_SIZE_MB" : "MAX_IMAGE_SIZE_MB"] ?? (isVideo ? "100" : "10"));
  const limitBytes = limitMb * 1024 * 1024;

  if (file.size > limitBytes) {
    res.status(413).json({
      success: false,
      message: `File too large. ${isVideo ? "Videos" : "Images"} must be under ${limitMb} MB.`,
      data:    null,
      error:   "FILE_TOO_LARGE",
    });
    return false;
  }
  return true;
}

// ── Public: GET sports media ──────────────────────────────────
export const getSportMedia = async (req, res, next) => {
  try {
    const { category } = req.query;
    const valid = ["basketball", "pickleball", "taekwondo"];
    if (!category || !valid.includes(category)) {
      return fail(res, `category must be one of: ${valid.join(", ")}`);
    }

    const cacheKey = sportCacheKey(category);
    // #region agent log
    logGalleryStep("galleryController.js:getSportMedia", "redis_get_start", { category, cacheKey });
    // #endregion
    const cached = await redisClient.get(cacheKey);
    // #region agent log
    logGalleryStep("galleryController.js:getSportMedia", "redis_get_done", { category, cacheHit: Boolean(cached) });
    // #endregion
    if (cached) {
      try {
        return ok(res, JSON.parse(cached));
      } catch (parseErr) {
        // #region agent log
        logGalleryStep("galleryController.js:getSportMedia", "cache_json_parse_failed", { category, error: parseErr.message }, "C");
        // #endregion
        throw parseErr;
      }
    }

    const media = await galleryService.getSportMedia(category);
    // #region agent log
    logGalleryStep("galleryController.js:getSportMedia", "db_query_done", { category, rowCount: media.length }, "A");
    // #endregion
    await redisClient.setEx(cacheKey, SPORT_TTL, JSON.stringify(media));
    // #region agent log
    logGalleryStep("galleryController.js:getSportMedia", "redis_set_done", { category });
    // #endregion

    return ok(res, media);
  } catch (err) {
    // #region agent log
    logGalleryStep("galleryController.js:getSportMedia", "handler_error", { code: err?.code ?? null, message: err?.message ?? null }, "A");
    // #endregion
    next(err);
  }
};

// ── Public: GET events media ──────────────────────────────────
export const getEventMedia = async (req, res, next) => {
  try {
    const cacheKey = eventsCacheKey();
    // #region agent log
    logGalleryStep("galleryController.js:getEventMedia", "redis_get_start", { cacheKey });
    // #endregion
    const cached = await redisClient.get(cacheKey);
    if (cached) {
      try {
        return ok(res, JSON.parse(cached));
      } catch (parseErr) {
        // #region agent log
        logGalleryStep("galleryController.js:getEventMedia", "cache_json_parse_failed", { error: parseErr.message }, "C");
        // #endregion
        throw parseErr;
      }
    }

    const media = await galleryService.getActiveEventMedia();
    // #region agent log
    logGalleryStep("galleryController.js:getEventMedia", "db_query_done", { rowCount: media.length }, "A");
    // #endregion
    await redisClient.setEx(cacheKey, EVENTS_TTL, JSON.stringify(media));

    return ok(res, media);
  } catch (err) {
    // #region agent log
    logGalleryStep("galleryController.js:getEventMedia", "handler_error", { code: err?.code ?? null, message: err?.message ?? null }, "A");
    // #endregion
    next(err);
  }
};

// ── Admin: GET sports media (all, no expiry filter) ───────────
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
    // #region agent log
    logGalleryStep("galleryController.js:getAdminSportMedia", "handler_error", { code: err?.code ?? null, message: err?.message ?? null }, "A");
    // #endregion
    next(err);
  }
};

// ── Admin: GET events media (all, including past) ─────────────
export const getAdminEventMedia = async (req, res, next) => {
  try {
    const media = await galleryService.getAllEventMedia();
    return ok(res, media);
  } catch (err) {
    // #region agent log
    logGalleryStep("galleryController.js:getAdminEventMedia", "handler_error", { code: err?.code ?? null, message: err?.message ?? null }, "A");
    // #endregion
    next(err);
  }
};

// ── Admin: POST upload sport media ────────────────────────────
export const uploadSportMedia = async (req, res, next) => {
  let cloudinaryPublicId = null;
  let isVideo = false;

  try {
    if (!req.file) return fail(res, "No file uploaded. Field name must be 'media'.");

    isVideo = req.file.mimetype.startsWith("video/");

    if (!enforceSizeLimit(res, req.file)) return;

    const parsed = sportUploadSchema.safeParse(req.body);
    if (!parsed.success) return fail(res, parsed.error.errors[0].message);
    const { category } = parsed.data;

    const uploaded = await uploadMedia(req.file.buffer, {
      folder: `gallery/${category}`,
      isVideo,
    });
    cloudinaryPublicId = uploaded.public_id;

    if (isVideo) {
      const maxSeconds = parseInt(process.env.MAX_VIDEO_DURATION_SECONDS ?? "60");
      if (uploaded.duration_seconds > maxSeconds) {
        await deleteMedia(cloudinaryPublicId, "video");
        cloudinaryPublicId = null; // already cleaned up — don't retry in catch
        return res.status(422).json({
          success: false,
          message: `Video exceeds the ${maxSeconds}-second limit (uploaded: ${uploaded.duration_seconds}s).`,
          data:    null,
          error:   "VIDEO_TOO_LONG",
        });
      }
    }

    const id = await galleryService.insertSportMedia({
      category,
      media_type:           isVideo ? "video" : "image",
      cloudinary_public_id: uploaded.public_id,
      media_url:            uploaded.media_url,
      thumbnail_url:        uploaded.thumbnail_url,
      duration_seconds:     uploaded.duration_seconds,
      admin_id:             req.user.id,
    });

    await redisClient.del(sportCacheKey(category));

    logger.info({ message: "gallery:sport:uploaded", id, category, media_type: isVideo ? "video" : "image" });

    return ok(
      res,
      { id, media_url: uploaded.media_url, thumbnail_url: uploaded.thumbnail_url, media_type: isVideo ? "video" : "image" },
      201,
    );
  } catch (err) {
    if (cloudinaryPublicId) {
      const rolledBack = await deleteMedia(cloudinaryPublicId, isVideo ? "video" : "image");
      if (!rolledBack) {
        logger.error({ message: "gallery:sport:rollback_failed", cloudinaryPublicId, originalError: err.message });
      }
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

    if (!enforceSizeLimit(res, req.file)) return;

    const parsed = eventUploadSchema.safeParse(req.body);
    if (!parsed.success) return fail(res, parsed.error.errors[0].message);
    const { event_at } = parsed.data;

    const uploaded = await uploadMedia(req.file.buffer, {
      folder: "gallery/events",
      isVideo,
    });
    cloudinaryPublicId = uploaded.public_id;

    if (isVideo) {
      const maxSeconds = parseInt(process.env.MAX_VIDEO_DURATION_SECONDS ?? "60");
      if (uploaded.duration_seconds > maxSeconds) {
        await deleteMedia(cloudinaryPublicId, "video");
        cloudinaryPublicId = null;
        return res.status(422).json({
          success: false,
          message: `Video exceeds the ${maxSeconds}-second limit (uploaded: ${uploaded.duration_seconds}s).`,
          data:    null,
          error:   "VIDEO_TOO_LONG",
        });
      }
    }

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
      const rolledBack = await deleteMedia(cloudinaryPublicId, isVideo ? "video" : "image");
      if (!rolledBack) {
        logger.error({ message: "gallery:event:rollback_failed", cloudinaryPublicId, originalError: err.message });
      }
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

    const deleted = await deleteMedia(row.cloudinary_public_id, row.media_type);
    if (!deleted) {
      logger.error({ message: "gallery:sport:cloudinary_delete_failed", id, publicId: row.cloudinary_public_id });
      return fail(res, "Failed to delete media from storage. Try again.", 502);
    }

    await galleryService.deleteSportMedia(id);

    // row.category is available from the DB fetch — only bust the affected cache
    await redisClient.del(sportCacheKey(row.category));

    logger.info({ message: "gallery:sport:deleted", id, category: row.category });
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

    const deleted = await deleteMedia(row.cloudinary_public_id, row.media_type);
    if (!deleted) {
      logger.error({ message: "gallery:event:cloudinary_delete_failed", id, publicId: row.cloudinary_public_id });
      return fail(res, "Failed to delete media from storage. Try again.", 502);
    }

    await galleryService.deleteEventMedia(id);
    await redisClient.del(eventsCacheKey());

    logger.info({ message: "gallery:event:deleted", id });
    return ok(res, { id });
  } catch (err) {
    next(err);
  }
};