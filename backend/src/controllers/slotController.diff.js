export const toggleSlotInstance = async (req, res, next) => {
  try {
    const { emitSlotUpdated } = await import("../utils/socketEmitter.js");
    const { toggleInstance } = await import("../services/slotTemplateService.js");
    const R = await import("../utils/response.js");

    const result = await toggleInstance(req.body);

    emitSlotUpdated({
      id: result.id,
      date: result.date,
      start_time: result.startTime,
      end_time: result.endTime,
      status: result.status,
    });

    return R.default.ok(res, result, "Slot instance toggled.");
  } catch (err) {
    next(err);
  }
};
