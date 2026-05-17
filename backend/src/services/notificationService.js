// src/services/notificationService.js
//
// All DB reads / writes for the `notifications` table.
//
// Notification types used in this project:
//   "booking_new"      — a visitor just submitted a booking request
//
// Metadata shape for booking_new:
//   { bookingId, displayId, name, phone, sport_type,
//     requested_date, requested_time, duration }

import pool from "../config/database.js";
import logger from "../utils/logger.js";

// ── Helpers ───────────────────────────────────────────────────

const toInt = (v, def) => {
  const n = Math.trunc(Number(v));
  return Number.isFinite(n) && n > 0 ? n : def;
};

// ── Writes ────────────────────────────────────────────────────

/**
 * Persist a new notification row.
 *
 * @param {object} params
 * @param {string}  params.type      — e.g. "booking_new"
 * @param {string}  params.title     — short headline shown in the bell dropdown
 * @param {string}  params.message   — full sentence shown under the title
 * @param {object=} params.metadata  — arbitrary JSON (bookingId, sport, etc.)
 * @returns {Promise<{ id: number, type, title, message, is_read, created_at }>}
 */
export const createNotification = async ({ type, title, message, metadata }) => {
  const [result] = await pool.execute(
    `INSERT INTO notifications (type, title, message, metadata)
     VALUES (?, ?, ?, ?)`,
    [
      type,
      title,
      message,
      metadata ? JSON.stringify(metadata) : null,
    ],
  );

  const id = result.insertId;
  logger.info({ message: "notification:created", id, type });

  return {
    id,
    type,
    title,
    message,
    is_read: 0,
    metadata: metadata ?? null,
    created_at: new Date().toISOString(),
  };
};

// ── Reads ─────────────────────────────────────────────────────

/**
 * Return paginated notifications, newest first.
 *
 * @param {object} opts
 * @param {number=} opts.page    — 1-based page number (default 1)
 * @param {number=} opts.limit   — rows per page (default 20, max 50)
 * @param {boolean|null=} opts.unreadOnly — filter to unread rows only
 * @returns {Promise<{ notifications: object[], unreadCount: number, hasMore: boolean }>}
 */
export const listNotifications = async ({
  page       = 1,
  limit      = 20,
  unreadOnly = false,
} = {}) => {
  const safeLimit = Math.min(toInt(limit, 20), 50);
  const safeOffset = (Math.max(toInt(page, 1), 1) - 1) * safeLimit;

  const where = unreadOnly ? "WHERE is_read = 0" : "";

  const [[{ total }]] = await pool.execute(
    `SELECT COUNT(*) AS total FROM notifications ${where}`,
  );

  const [rows] = await pool.execute(
    `SELECT id, type, title, message, is_read, metadata, created_at, read_at
     FROM notifications
     ${where}
     ORDER BY created_at DESC
     LIMIT ${safeLimit} OFFSET ${safeOffset}`,
  );

  // Parse JSON metadata stored as a string
  const notifications = rows.map((r) => ({
    ...r,
    metadata: r.metadata
      ? (typeof r.metadata === "string" ? JSON.parse(r.metadata) : r.metadata)
      : null,
  }));

  // Always return the total unread count regardless of the unreadOnly filter
  const [[{ unreadCount }]] = await pool.execute(
    `SELECT COUNT(*) AS unreadCount FROM notifications WHERE is_read = 0`,
  );

  return {
    notifications,
    unreadCount: Number(unreadCount),
    hasMore: safeOffset + safeLimit < Number(total),
    total: Number(total),
  };
};

/**
 * Return only the unread count (cheap HEAD-style ping).
 *
 * @returns {Promise<number>}
 */
export const getUnreadCount = async () => {
  const [[{ cnt }]] = await pool.execute(
    `SELECT COUNT(*) AS cnt FROM notifications WHERE is_read = 0`,
  );
  return Number(cnt);
};

// ── Mark-read mutations ───────────────────────────────────────

/**
 * Mark a single notification as read.
 *
 * @param {number} id
 * @returns {Promise<boolean>} true if the row existed and was updated
 */
export const markOneRead = async (id) => {
  const [result] = await pool.execute(
    `UPDATE notifications
        SET is_read = 1, read_at = NOW()
      WHERE id = ? AND is_read = 0`,
    [id],
  );
  return result.affectedRows > 0;
};

/**
 * Mark every unread notification as read in one shot.
 *
 * @returns {Promise<number>} number of rows updated
 */
export const markAllRead = async () => {
  const [result] = await pool.execute(
    `UPDATE notifications
        SET is_read = 1, read_at = NOW()
      WHERE is_read = 0`,
  );
  logger.info({ message: "notifications: all marked read", count: result.affectedRows });
  return result.affectedRows;
};