// src/services/notificationService.js
import pool from "../config/database.js";
import logger from "../utils/logger.js";
// ── ADD this import at the top of the file ────────────────────
import { sendPushToAllAdmins } from "./pushService.js";
const toInt = (v, def) => {
  const n = Math.trunc(Number(v));
  return Number.isFinite(n) && n > 0 ? n : def;
};

// ── Writes ────────────────────────────────────────────────────

export const createNotification = async ({ type, title, message, metadata }) => {
  const [result] = await pool.execute(
    `INSERT INTO notifications (type, title, message, metadata) VALUES (?, ?, ?, ?)`,
    [type, title, message, metadata ? JSON.stringify(metadata) : null],
  );
  const id = result.insertId;
 logger.info({ message: "notification:created", id, type });

  // Fire-and-forget — never awaited, never blocks the booking flow
  sendPushToAllAdmins({ title, body: message, url: "/admin/bookings", bookingId: metadata?.bookingId ?? null })
    .catch((err) => logger.error({ message: "push:trigger_failed", error: err.message }));
  return {
    id,
    type,
    title,
    message,
    is_read:    0,
    metadata:   metadata ?? null,
    created_at: new Date().toISOString(),
  };
  // Fire-and-forget — never awaited, never throws into the booking flow
sendPushToAllAdmins({ title, body: message, url: '/admin/bookings', bookingId: metadata?.bookingId })
  .catch(err => logger.error({ message: 'push:send_failed', error: err.message }));
};

// ── Reads ─────────────────────────────────────────────────────

export const listNotifications = async ({ page = 1, limit = 20, unreadOnly = false } = {}) => {
  const safeLimit  = Math.min(toInt(limit, 20), 50);
  const safeOffset = (Math.max(toInt(page, 1), 1) - 1) * safeLimit;
  const where      = unreadOnly ? "WHERE is_read = 0" : "";

  const [[{ total }]] = await pool.execute(
    `SELECT COUNT(*) AS total FROM notifications ${where}`,
  );

  const [rows] = await pool.execute(
    `SELECT id, type, title, message, is_read, metadata, created_at, read_at
     FROM notifications ${where}
     ORDER BY created_at DESC
     LIMIT ${safeLimit} OFFSET ${safeOffset}`,
  );

  const notifications = rows.map((r) => ({
    ...r,
    metadata: r.metadata
      ? (typeof r.metadata === "string" ? JSON.parse(r.metadata) : r.metadata)
      : null,
  }));

  const [[{ unreadCount }]] = await pool.execute(
    `SELECT COUNT(*) AS unreadCount FROM notifications WHERE is_read = 0`,
  );

  return {
    notifications,
    unreadCount: Number(unreadCount),
    hasMore:     safeOffset + safeLimit < Number(total),
    total:       Number(total),
  };
};

export const getUnreadCount = async () => {
  const [[{ cnt }]] = await pool.execute(
    `SELECT COUNT(*) AS cnt FROM notifications WHERE is_read = 0`,
  );
  return Number(cnt);
};

// ── Mark-read mutations ───────────────────────────────────────

export const markOneRead = async (id) => {
  const [result] = await pool.execute(
    `UPDATE notifications SET is_read = 1, read_at = NOW() WHERE id = ? AND is_read = 0`,
    [id],
  );
  return result.affectedRows > 0;
};

export const markAllRead = async () => {
  const [result] = await pool.execute(
    `UPDATE notifications SET is_read = 1, read_at = NOW() WHERE is_read = 0`,
  );
  logger.info({ message: "notifications: all marked read", count: result.affectedRows });
  return result.affectedRows;
};