import * as slotService from "../services/slotService.js";
import * as R from "../utils/response.js";
import {
  listTemplates  as listTemplatesSvc,
  createTemplate as createTemplateSvc,
  deleteTemplate as deleteTemplateSvc,
  toggleInstance,
} from "../services/slotTemplateService.js";
import {
  emitSlotUpdated,
  emitBookingUpdated,
  emitSlotsRefresh,
} from "../utils/socketEmitter.js";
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
    const rawCourtId = req.query.court_id;
    const courtId = rawCourtId ? Number(rawCourtId) : null;
    if (
      courtId !== null &&
      (!Number.isSafeInteger(courtId) || courtId < 1)
    ) {
      return R.badRequest(res, "Invalid court ID.");
    }
    // Checkout revalidation bypasses the short slot cache after authentication.
    const fetchSlots = () =>
      withDeadlockRetry(() => slotService.getPublicSlots(courtId));
    const data =
      req.query.fresh === "1"
        ? await fetchSlots()
        : await getOrSetCache(
            cacheKey.publicSlots(courtId || "default"),
            fetchSlots,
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
    emitSlotsRefresh();
    for (const booking of result.rejectedBookingDetails ?? []) {
      emitBookingUpdated(booking.id, booking.displayId, "rejected");
    }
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
    emitSlotsRefresh();
    return R.created(res, result, "Template created.");
  } catch (err) { next(err); }
};

export const deleteTemplate = async (req, res, next) => {
  try {
    const result = await deleteTemplateSvc(req.params.id);
    emitSlotsRefresh();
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
    emitSlotsRefresh();
    await invalidateBookingCaches();
    return R.ok(res, result, "Slot instance toggled.");
  } catch (err) { next(err); }
};