import { redisClient } from "../middleware/session.js";
import logger from "./logger.js";

const DEFAULT_TTL_SEC = Number(process.env.CACHE_DASHBOARD_TTL_SEC) || 30;
const SLOTS_TTL_SEC = Number(process.env.CACHE_SLOTS_TTL_SEC) || 15;

const VALID_RANGES = ["week", "month", "year"];

export const cacheKey = {
  dashboard: (sport, range = "week") =>
    `cache:dashboard:${sport || "all"}:${VALID_RANGES.includes(range) ? range : "week"}`,
  publicSlots: (courtId = "default") => `cache:slots:public:${courtId}`,
  bookingTabCounts: () => "cache:bookings:status-counts",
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
  const sports = ["all", "basketball", "pickleball"];
  const ranges = VALID_RANGES;

  // Invalidate every sport × range combination so no stale
  // trend data survives a booking mutation.
  const dashboardKeys = sports.flatMap((s) =>
    ranges.map((r) => cacheKey.dashboard(s, r))
  );

  const slotKeys = [];
  try {
    for await (const key of redisClient.scanIterator({
      MATCH: "cache:slots:public:*",
      COUNT: 100,
    })) {
      slotKeys.push(key);
    }
  } catch (err) {
    logger.warn({
      message: "cache:slot_keys_scan_failed",
      error: err.message,
    });
  }

  await invalidateCache(
    ...dashboardKeys,
    ...slotKeys,
    cacheKey.publicSlots(),
    cacheKey.bookingTabCounts(),
  );
};

// ── Stampede protection ───────────────────────────────────────
const inFlight = new Map();

export const getOrSetCache = async (key, fn, ttlSec) => {
  const cached = await getCache(key);
  if (cached) return cached;

  if (inFlight.has(key)) return inFlight.get(key);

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