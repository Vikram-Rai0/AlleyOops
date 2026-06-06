// src/services/pushService.js
import webPush from "web-push";
import pool    from "../config/database.js";
import logger  from "../utils/logger.js";

const VAPID_CONFIGURED =
  !!process.env.VAPID_EMAIL &&
  !!process.env.VAPID_PUBLIC_KEY &&
  !!process.env.VAPID_PRIVATE_KEY;

if (VAPID_CONFIGURED) {
  webPush.setVapidDetails(
    process.env.VAPID_EMAIL,
    process.env.VAPID_PUBLIC_KEY,
    process.env.VAPID_PRIVATE_KEY,
  );
} else {
  logger.warn({ message: "push:vapid_not_configured — push notifications disabled" });
}

// ── Upsert a device subscription ─────────────────────────────
export const saveSubscription = async (adminId, subscription) => {
  const { endpoint, keys: { p256dh, auth } } = subscription;

  await pool.execute(
    `INSERT INTO push_subscriptions (admin_id, endpoint, p256dh, auth)
     VALUES (?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE
       admin_id = VALUES(admin_id),
       p256dh   = VALUES(p256dh),
       auth     = VALUES(auth)`,
    [adminId, endpoint, p256dh, auth],
  );

  logger.info({ message: "push:subscribed", adminId });
};

// ── Remove a subscription by endpoint ────────────────────────
export const removeSubscription = async (endpoint) => {
  const [result] = await pool.execute(
    `DELETE FROM push_subscriptions WHERE endpoint = ?`,
    [endpoint],
  );
  logger.info({ message: "push:unsubscribed", removed: result.affectedRows });
};

// ── Send to every active subscription ────────────────────────
export const sendPushToAllAdmins = async (payload) => {
  if (!VAPID_CONFIGURED) return;

  const [rows] = await pool.execute(
    `SELECT id, endpoint, p256dh, auth FROM push_subscriptions`,
  );

  if (rows.length === 0) return;

  await Promise.allSettled(
    rows.map(async (row) => {
      const subscription = {
        endpoint: row.endpoint,
        keys: { p256dh: row.p256dh, auth: row.auth },
      };
      try {
        await webPush.sendNotification(
          subscription,
          JSON.stringify(payload),
          { TTL: 86_400 }, // 24 h — survives overnight
        );
      } catch (err) {
        if (err.statusCode === 410 || err.statusCode === 404) {
          // Subscription revoked or expired — auto-clean
          await removeSubscription(row.endpoint).catch(() => {});
          logger.info({ message: "push:stale_removed" });
        } else {
          logger.error({ message: "push:delivery_failed", error: err.message });
        }
      }
    }),
  );
};