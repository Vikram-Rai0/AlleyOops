// src/controllers/courtController.js
import * as courtService from "../services/courtService.js";
import * as R from "../utils/response.js";

// GET /api/courts  (public – only active courts)
export const getActiveCourts = async (req, res, next) => {
  try {
    const { sport_type, page, limit } = req.query;
    const { courts, pagination } = await courtService.getActiveCourts({ sport_type, page, limit });
    return R.paginated(res, courts, pagination, "Courts fetched.");
  } catch (err) {
    next(err);
  }
};

// GET /api/admin/courts  (admin – all courts)
export const getAllCourts = async (req, res, next) => {
  try {
    const { sport_type, status, page, limit } = req.query;
    const { courts, pagination } = await courtService.getAllCourts({ sport_type, status, page, limit });
    return R.paginated(res, courts, pagination, "Courts fetched.");
  } catch (err) {
    next(err);
  }
};

// POST /api/admin/courts
export const createCourt = async (req, res, next) => {
  try {
    const court = await courtService.createCourt(req.body);
    return R.created(res, court, "Court created successfully.");
  } catch (err) {
    next(err);
  }
};

// PATCH /api/admin/courts/:id
export const updateCourt = async (req, res, next) => {
  try {
    const court = await courtService.updateCourt(req.params.id, req.body);
    return R.ok(res, court, "Court updated successfully.");
  } catch (err) {
    next(err);
  }
};

// PATCH /api/admin/courts/:id/toggle-status
export const toggleCourtStatus = async (req, res, next) => {
  try {
    const result = await courtService.toggleCourtStatus(req.params.id);
    return R.ok(res, result, `Court ${result.status === "active" ? "activated" : "deactivated"}.`);
  } catch (err) {
    next(err);
  }
};
