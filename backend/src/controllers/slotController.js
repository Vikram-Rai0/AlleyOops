import * as slotService from "../services/slotService.js";
import * as R from "../utils/response.js";
import {
  listTemplates  as listTemplatesSvc,
  createTemplate as createTemplateSvc,
  deleteTemplate as deleteTemplateSvc,
  toggleInstance,
} from "../services/slotTemplateService.js";
import { emitSlotUpdated } from "../utils/socketEmitter.js";
import {
  cacheKey,
  getOrSetCache,          // ← replaces manual get/set
  invalidateBookingCaches,
  SLOTS_TTL_SEC,
} from "../utils/cache.js";
import { withDeadlockRetry } from "../utils/withDeadlockRetry.js";

// ── Public ─────────────────────────────────────────────────────
export const getPublicSlots = async (req, res, next) => {
  try {
    // getOrSetCache: coalesces concurrent misses (fixes double-reload)
    // withDeadlockRetry: retries on ER_LOCK_DEADLOCK (fixes 500s)
    const data = await getOrSetCache(
      cacheKey.publicSlots(),
      () => withDeadlockRetry(() => slotService.getPublicSlots()),
      SLOTS_TTL_SEC,
    );
    return R.ok(res, data, "Slots fetched.");
  } catch (err) { next(err); }
};

// ── Admin: slot instances ──────────────────────────────────────
export const getAllSlots = async (req, res, next) => {
  try {
    const { page, limit, date, status, court_id } = req.query;
    const { slots, pagination } = await slotService.listAllSlots({
      page, limit, date, status, court_id,
    });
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