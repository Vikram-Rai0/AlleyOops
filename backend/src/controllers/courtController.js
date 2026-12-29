// src/controllers/courtController.js
import * as courtService from "../services/courtService.js";
import * as R from "../utils/response.js";
import { emitCourtUpdated, emitSlotsRefresh } from "../utils/socketEmitter.js";

// GET /api/courts  (public — active courts only)
export const getActiveCourts = async (req, res, next) => {
  try {
    const { sport_type, page, limit } = req.query;
    const data = await courtService.getActiveCourts({ sport_type, page, limit });
    return R.paginated(res, data.courts, data.pagination, "Courts fetched.");
  } catch (err) {
    next(err);
  }
};

// GET /api/admin/courts  (admin — all courts)
export const getAllCourts = async (req, res, next) => {
  try {
    const { sport_type, status, page, limit } = req.query;
    const data = await courtService.getAllCourts({ sport_type, status, page, limit });
    return R.paginated(res, data.courts, data.pagination, "Courts fetched.");
  } catch (err) {
    next(err);
  }
};

// PATCH /api/admin/courts/:id
export const updateCourt = async (req, res, next) => {
  try {
    const court = await courtService.updateCourt(req.params.id, req.body);
    emitCourtUpdated(court);
    emitSlotsRefresh();
    return R.ok(res, court, "Court updated successfully.");
  } catch (err) {
    next(err);
  }
};

// PATCH /api/admin/courts/:id/toggle-status
export const toggleCourtStatus = async (req, res, next) => {
  try {
    const result = await courtService.toggleCourtStatus(req.params.id);
    emitCourtUpdated(result);
    emitSlotsRefresh();
    return R.ok(
      res,
      result,
      `Court ${result.status === "active" ? "activated" : "deactivated"}.`,
    );
  } catch (err) {
    next(err);
  }
};