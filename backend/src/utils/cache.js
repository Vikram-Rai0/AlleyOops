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

export const invalidateBookingCaches = async () => {
  await invalidateCache(
    cacheKey.dashboard("all"),
    cacheKey.dashboard("basketball"),
    cacheKey.dashboard("pickleball"),
    cacheKey.publicSlots(),
    cacheKey.bookingTabCounts(),
  );
};

// ── Stampede protection ───────────────────────────────────────
// Single-process on Railway → an in-memory Map safely coalesces
// concurrent cache misses into one DB call per key.
const inFlight = new Map();

/**
 * Read-through cache with stampede protection.
 * If N callers miss the cache simultaneously, only the FIRST one
 * calls fn(). The other N-1 await the same promise instead of
 * firing N duplicate DB queries.
 *
 * Usage:
 *   const data = await getOrSetCache(key, () => expensiveDbCall(), ttl);
 */
export const getOrSetCache = async (key, fn, ttlSec) => {
  // 1. Warm cache → return immediately
  const cached = await getCache(key);
  if (cached) return cached;

  // 2. Another caller is already fetching → share their promise
  if (inFlight.has(key)) return inFlight.get(key);

  // 3. First miss: run fn(), broadcast result to all waiting callers
  const promise = fn()
    .then(async (data) => {
      await setCache(key, data, ttlSec);
      inFlight.delete(key);
      return data;
    })
    .catch((err) => {
      inFlight.delete(key);
      throw err;
    });

  inFlight.set(key, promise);
  return promise;
};

export { SLOTS_TTL_SEC, DEFAULT_TTL_SEC };