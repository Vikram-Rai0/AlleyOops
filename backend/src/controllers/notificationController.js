// src/controllers/notificationController.js
import * as notificationService from "../services/notificationService.js";
import * as R from "../utils/response.js";

const toInt = (v, def) => {
  const n = Math.trunc(Number(v));
  return Number.isFinite(n) && n > 0 ? n : def;
};

// GET /api/admin/notifications?page=1&limit=20&unread=true
export const getNotifications = async (req, res, next) => {
  try {
    const page       = toInt(req.query.page, 1);
    const limit      = toInt(req.query.limit, 20);
    const unreadOnly = req.query.unread === "true";

    const result = await notificationService.listNotifications({ page, limit, unreadOnly });
    return R.ok(res, result, "Notifications fetched.");
  } catch (err) {
    next(err);
  }
};

// GET /api/admin/notifications/unread-count
// Must be registered BEFORE /:id/read to avoid route collision
export const getUnreadCount = async (req, res, next) => {
  try {
    const unreadCount = await notificationService.getUnreadCount();
    return R.ok(res, { unreadCount }, "Unread count fetched.");
  } catch (err) {
    next(err);
  }
};

// PATCH /api/admin/notifications/:id/read
export const markNotificationRead = async (req, res, next) => {
  try {
    const id = toInt(req.params.id, null);
    if (!id) return R.badRequest(res, "Invalid notification ID.");

    const updated = await notificationService.markOneRead(id);
    if (!updated) return R.ok(res, null, "Notification already read or not found.");
    return R.ok(res, { id }, "Notification marked as read.");
  } catch (err) {
    next(err);
  }
};

// PATCH /api/admin/notifications/read-all
export const markAllNotificationsRead = async (req, res, next) => {
  try {
    const count = await notificationService.markAllRead();
    return R.ok(res, { updated: count }, "All notifications marked as read.");
  } catch (err) {
    next(err);
  }
};