// src/controllers/pushController.js
import * as pushService from "../services/pushService.js";
import * as R           from "../utils/response.js";

// GET /api/admin/vapid-key
export const getVapidKey = (_req, res) => {
  const publicKey = process.env.VAPID_PUBLIC_KEY;
  if (!publicKey) {
    return res.status(503).json({ success: false, message: "Push not configured.", data: null });
  }
  return R.ok(res, { publicKey }, "VAPID key fetched.");
};

// POST /api/admin/push-subscribe
export const subscribePush = async (req, res, next) => {
  try {
    const { endpoint, keys } = req.body ?? {};
    if (!endpoint || !keys?.p256dh || !keys?.auth) {
      return R.badRequest(res, "Invalid push subscription object.");
    }
    await pushService.saveSubscription(req.session.userId, req.body);
    return R.ok(res, null, "Push subscription saved.");
  } catch (err) {
    next(err);
  }
};

// DELETE /api/admin/push-subscribe
export const unsubscribePush = async (req, res, next) => {
  try {
    const { endpoint } = req.body ?? {};
    if (!endpoint) return R.badRequest(res, "Endpoint required.");
    await pushService.removeSubscription(endpoint);
    return R.ok(res, null, "Push subscription removed.");
  } catch (err) {
    next(err);
  }
};