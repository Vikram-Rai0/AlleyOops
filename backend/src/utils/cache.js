import { redisClient } from "../middleware/session.js";
import logger from "./logger.js";

const DEFAULT_TTL_SEC = Number(process.env.CACHE_DASHBOARD_TTL_SEC) || 30;
const SLOTS_TTL_SEC   = Number(process.env.CACHE_SLOTS_TTL_SEC)     || 15;

export const cacheKey = {
  dashboard:        (sport) => `cache:dashboard:${sport || "all"}`,
  publicSlots:      ()      => "cache:slots:public",
  bookingTabCounts: ()      => "cache:bookings:status-counts",
};

export const getCache = async (key) => {
  try {
    const raw = await redisClient.get(key);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch (err) {
    logger.warn({ message: "cache:get_failed", key, error: err.message });
    return null;
  }
};

export const setCache = async (key, value, ttlSec) => {
  const resolvedTtl = ttlSec ?? DEFAULT_TTL_SEC;
  try {
    await redisClient.set(key, JSON.stringify(value), { EX: resolvedTtl });
  } catch (err) {
    logger.warn({ message: "cache:set_failed", key, error: err.message });
  }
};

export const invalidateCache = async (...keys) => {
  if (!keys.length) return;
  try {
    await redisClient.del(keys);
  } catch (err) {
    logger.warn({ message: "cache:invalidate_failed", keys, error: err.message });
  }
};

/** Drop dashboard + public slot caches after any booking/slot mutation. */
export const invalidateBookingCaches = async () => {
  await invalidateCache(
    cacheKey.dashboard("all"),
    cacheKey.dashboard("basketball"),
    cacheKey.dashboard("pickleball"),
    cacheKey.publicSlots(),
    cacheKey.bookingTabCounts(),
  );
};

export { SLOTS_TTL_SEC, DEFAULT_TTL_SEC };