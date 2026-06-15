// server/src/services/galleryService.js
import pool from "../config/database.js";

// ── Sports gallery ────────────────────────────────────────────

/** Public: media for one category, newest first, capped at 100. */
export const getSportMedia = async (category) => {
  const [rows] = await pool.execute(
    `SELECT id, category, media_type, media_url, thumbnail_url, duration_seconds, created_at
     FROM gallery_media
     WHERE category = ?
     ORDER BY created_at DESC
     LIMIT 100`,
    [category],
  );
  return rows;
};

/** Admin: all media for one category, no expiry filter. */
export const getSportMediaAdmin = async (category) => {
  const [rows] = await pool.execute(
    `SELECT id, category, media_type, media_url, thumbnail_url, duration_seconds, created_at
     FROM gallery_media
     WHERE category = ?
     ORDER BY created_at DESC
     LIMIT 100`,
    [category],
  );
  return rows;
};

/** Insert a new sport media row. */
export const insertSportMedia = async ({
  category,
  media_type,
  cloudinary_public_id,
  media_url,
  thumbnail_url,
  duration_seconds,
  admin_id,
}) => {
  const [result] = await pool.execute(
    `INSERT INTO gallery_media
       (category, media_type, cloudinary_public_id, media_url, thumbnail_url, duration_seconds, uploaded_by)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [category, media_type, cloudinary_public_id, media_url, thumbnail_url ?? null, duration_seconds ?? null, admin_id],
  );
  return result.insertId;
};

/** Fetch cloudinary_public_id + media_type for a sport media row (needed for delete). */
export const getSportMediaById = async (id) => {
  const [[row]] = await pool.execute(
    `SELECT id, cloudinary_public_id, media_type
     FROM gallery_media
     WHERE id = ?`,
    [id],
  );
  return row ?? null;
};

/** Hard-delete a sport media row. */
export const deleteSportMedia = async (id) => {
  await pool.execute(`DELETE FROM gallery_media WHERE id = ?`, [id]);
};

// ── Events gallery ────────────────────────────────────────────

/** Public: upcoming events only (event_at > NOW()), ordered soonest first. */
export const getActiveEventMedia = async () => {
  const [rows] = await pool.execute(
    `SELECT id, media_type, media_url, thumbnail_url, duration_seconds, event_at, created_at
     FROM gallery_event_media
     WHERE event_at > NOW()
     ORDER BY event_at ASC
     LIMIT 100`,
  );
  return rows;
};

/** Admin: all event media including past events. */
export const getAllEventMedia = async () => {
  const [rows] = await pool.execute(
    `SELECT id, media_type, media_url, thumbnail_url, duration_seconds, event_at, created_at
     FROM gallery_event_media
     ORDER BY event_at DESC
     LIMIT 100`,
  );
  return rows;
};

/** Insert a new event media row. */
export const insertEventMedia = async ({
  media_type,
  cloudinary_public_id,
  media_url,
  thumbnail_url,
  duration_seconds,
  event_at,
  admin_id,
}) => {
  const [result] = await pool.execute(
    `INSERT INTO gallery_event_media
       (media_type, cloudinary_public_id, media_url, thumbnail_url, duration_seconds, event_at, uploaded_by)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [media_type, cloudinary_public_id, media_url, thumbnail_url ?? null, duration_seconds ?? null, event_at, admin_id],
  );
  return result.insertId;
};

/** Fetch cloudinary_public_id + media_type for an event media row. */
export const getEventMediaById = async (id) => {
  const [[row]] = await pool.execute(
    `SELECT id, cloudinary_public_id, media_type
     FROM gallery_event_media
     WHERE id = ?`,
    [id],
  );
  return row ?? null;
};

/** Hard-delete an event media row. */
export const deleteEventMedia = async (id) => {
  await pool.execute(`DELETE FROM gallery_event_media WHERE id = ?`, [id]);
};

// ── Cleanup job helpers ───────────────────────────────────────

/** Fetch all expired event media rows (for the nightly cleanup cron). */
export const getExpiredEventMedia = async () => {
  const [rows] = await pool.execute(
    `SELECT id, cloudinary_public_id, media_type
     FROM gallery_event_media
     WHERE event_at <= NOW()`,
  );
  return rows;
};

/** Batch hard-delete event media rows by IDs after Cloudinary cleanup. */
export const batchDeleteEventMedia = async (ids) => {
  if (!ids.length) return;
  const placeholders = ids.map(() => "?").join(",");
  await pool.execute(
    `DELETE FROM gallery_event_media WHERE id IN (${placeholders})`,
    ids,
  );
};