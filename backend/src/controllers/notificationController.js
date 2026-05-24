// src/controllers/notificationController.js
import * as notificationService from "../services/notificationService.js";
import * as R from "../utils/response.js";

// Shared safe integer parser — mirrors the toInt helper in service layer
const toInt = (v, def) => {
  const n = Math.trunc(Number(v));
  return Number.isFinite(n) && n > 0 ? n : def;
};

// GET /api/admin/notifications?page=1&limit=20&unread=true
export const getNotifications = async (req, res, next) => {
  try {
    // FIX: guard page/limit against NaN — Number("abc") = NaN would reach the service
    const page       = toInt(req.query.page, 1);
    const limit      = toInt(req.query.limit, 20);
    const unreadOnly = req.query.unread === "true";

    const result = await notificationService.listNotifications({ page, limit, unreadOnly });
    return R.ok(res, result, "Notifications fetched.");
  } catch (err) {
    next(err);
  }
};

// PATCH /api/admin/notifications/:id/read
export const markNotificationRead = async (req, res, next) => {
  try {
    // FIX: validate :id is a positive integer before hitting the DB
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