import * as dashboardService from "../services/dashboardService.js";
import * as R from "../utils/response.js";
import { cacheKey, getCache, setCache } from "../utils/cache.js";

const DASHBOARD_TTL_SEC = Number(process.env.CACHE_DASHBOARD_TTL_SEC) || 30;
const VALID_RANGES = ["week", "month", "year"];

// GET /api/admin/dashboard?sport=basketball|pickleball&range=week|month|year
export const getDashboard = async (req, res, next) => {
  try {
    const sport = req.query.sport || null;
    const range = VALID_RANGES.includes(req.query.range) ? req.query.range : "week";
    const key   = cacheKey.dashboard(sport, range);

    const cached = await getCache(key);
    if (cached) return R.ok(res, cached, "Dashboard data fetched.");

    const data = await dashboardService.getDashboardStats(sport, range);
    await setCache(key, data, DASHBOARD_TTL_SEC);
    return R.ok(res, data, "Dashboard data fetched.");
  } catch (err) {
    next(err);
  }
};