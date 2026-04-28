// src/controllers/slotController.js
import * as slotService from "../services/slotService.js";
import * as R from "../utils/response.js";

// GET /api/slots  (public – available slots for booking form)
export const getAvailableSlots = async (req, res, next) => {
  try {
    const { court_id, date, sport_type, limit } = req.query;
    const slots = await slotService.getAvailableSlots({
      court_id,
      date,
      sport_type,
      limit,
    });
    return R.ok(res, slots, "Available slots fetched.");
  } catch (err) {
    next(err);
  }
};

// GET /api/admin/slots  (admin – all slots with filters)
export const getAllSlots = async (req, res, next) => {
  try {
    const { page, limit, date, status, sport_type, court_id } = req.query;
    const { slots, pagination } = await slotService.listAllSlots({
      page,
      limit,
      date,
      status,
      sport_type,
      court_id,
    });
    return R.paginated(res, slots, pagination, "Slots fetched.");
  } catch (err) {
    next(err);
  }
};

// POST /api/admin/slots
export const createSlot = async (req, res, next) => {
  try {
    const slot = await slotService.createSlot(req.body);
    return R.created(res, slot, "Slot created successfully.");
  } catch (err) {
    next(err);
  }
};

// DELETE /api/admin/slots/:id
export const deleteSlot = async (req, res, next) => {
  try {
    const result = await slotService.deleteSlot(req.params.id);
    return R.ok(res, result, "Slot deleted successfully.");
  } catch (err) {
    next(err);
  }
};
