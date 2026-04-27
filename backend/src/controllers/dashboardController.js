// src/controllers/dashboardController.js
import * as dashboardService from "../services/dashboardService.js";
import * as R from "../utils/response.js";

// GET /api/admin/dashboard?sport=basketball|pickleball
export const getDashboard = async (req, res, next) => {
  try {
    const sport = req.query.sport || null;
    const data  = await dashboardService.getDashboardStats(sport);
    return R.ok(res, data, "Dashboard data fetched.");
  } catch (err) {
    next(err);
  }
};
