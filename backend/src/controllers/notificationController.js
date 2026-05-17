// src/controllers/notificationController.js
import * as notificationService from "../services/notificationService.js";
import * as R from "../utils/response.js";

// GET /api/admin/notifications?page=1&limit=20&unread=true
export const getNotifications = async (req, res, next) => {
  try {
    const page       = req.query.page  ? Number(req.query.page)  : 1;
    const limit      = req.query.limit ? Number(req.query.limit) : 20;
    const unreadOnly = req.query.unread === "true";

    const result = await notificationService.listNotifications({
      page,
      limit,
      unreadOnly,
    });

    return R.ok(res, result, "Notifications fetched.");
  } catch (err) {
    next(err);
  }
};

// PATCH /api/admin/notifications/:id/read
export const markNotificationRead = async (req, res, next) => {
  try {
    const updated = await notificationService.markOneRead(Number(req.params.id));
    if (!updated) {
      return R.ok(res, null, "Notification already read or not found.");
    }
    return R.ok(res, { id: Number(req.params.id) }, "Notification marked as read.");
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