// src/controllers/slotController.js  (FULL REPLACEMENT)
import * as slotService from "../services/slotService.js";
import * as R from "../utils/response.js";
import {
  listTemplates  as listTemplatesSvc,
  createTemplate as createTemplateSvc,
  deleteTemplate as deleteTemplateSvc,
  toggleInstance,
} from "../services/slotTemplateService.js";
import { emitSlotUpdated } from "../utils/socketEmitter.js";
import { cacheKey, getCache, setCache, invalidateBookingCaches } from "../utils/cache.js";

const SLOTS_TTL_SEC = Number(process.env.CACHE_SLOTS_TTL_SEC) || 15;

// ── Public ─────────────────────────────────────────────────────
export const getPublicSlots = async (req, res, next) => {
  try {
    const key    = cacheKey.publicSlots();
    const cached = await getCache(key);
    if (cached) return R.ok(res, cached, "Slots fetched.");

    const data = await slotService.getPublicSlots();
    await setCache(key, data, SLOTS_TTL_SEC);
    return R.ok(res, data, "Slots fetched.");
  } catch (err) { next(err); }
};

// ── Admin: slot instances ──────────────────────────────────────
export const getAllSlots = async (req, res, next) => {
  try {
    const { page, limit, date, status, court_id } = req.query;
    const { slots, pagination } = await slotService.listAllSlots({ page, limit, date, status, court_id });
    return R.paginated(res, slots, pagination, "Slots fetched.");
  } catch (err) { next(err); }
};

export const deleteSlot = async (req, res, next) => {
  try {
    const result = await slotService.deleteSlot(req.params.id);
    await invalidateBookingCaches();
    return R.ok(res, result, "Slot deleted.");
  } catch (err) { next(err); }
};

// ── Admin: slot templates ──────────────────────────────────────
export const listTemplates = async (req, res, next) => {
  try {
    const result = await listTemplatesSvc();
    return R.ok(res, result, "Templates fetched.");
  } catch (err) { next(err); }
};

export const createTemplate = async (req, res, next) => {
  try {
    const result = await createTemplateSvc(req.body);
    return R.created(res, result, "Template created.");
  } catch (err) { next(err); }
};

export const deleteTemplate = async (req, res, next) => {
  try {
    const result = await deleteTemplateSvc(req.params.id);
    return R.ok(res, result, "Template deleted.");
  } catch (err) { next(err); }
};

// ── Toggle: emits slot:updated so public booking page refreshes ─
export const toggleSlotInstance = async (req, res, next) => {
  try {
    const result = await toggleInstance(req.body);

    // Broadcast the new status to all connected visitors
    emitSlotUpdated({
      id:         result.id,
      date:       result.date,
      start_time: result.start_time ?? result.startTime,
      end_time:   result.end_time   ?? result.endTime,
      status:     result.status,
    });

    await invalidateBookingCaches();
    return R.ok(res, result, "Slot instance toggled.");
  } catch (err) { next(err); }
};