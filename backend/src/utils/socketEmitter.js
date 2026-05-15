// src/utils/socketEmitter.js
// Thin helper layer that controllers call after a successful DB mutation.
// Centralising event names here prevents typos between server and client.
//
// Event catalogue
// ───────────────
// TO "public:slots" room (all visitors):
//   slot:updated       { slotId, date, startTime, endTime, status }
//   slots:batch        [{ slotId, date, startTime, endTime, status }, ...]
//
// TO "admin" room (authenticated admins):
//   booking:new        full booking row (same shape as listBookings returns)
//   booking:updated    { id, displayId, status }
//   dashboard:refresh  {}  (tells Dashboard to re-fetch KPIs)
//   notification:new   { id, type, title, message, is_read, metadata, created_at }
//
// TO "user:<sessionId>" room (single user):
//   waitlist:available { slotId, date, startTime, endTime, position: 1 }

import { getIO } from "../socket/index.js";
import logger from "./logger.js";

const emit = (room, event, payload) => {
  try {
    getIO().to(room).emit(event, payload);
  } catch (err) {
    logger.warn({ message: "socketEmitter: IO not ready", event, err: err.message });
  }
};

// ── Slot events ───────────────────────────────────────────────

export const emitSlotUpdated = (slot) => {
  emit("public:slots", "slot:updated", {
    slotId:    slot.slotId ?? slot.id,
    date:      slot.date,
    startTime: String(slot.startTime ?? slot.start_time).slice(0, 5),
    endTime:   String(slot.endTime   ?? slot.end_time).slice(0, 5),
    status:    slot.status,
  });
};

export const emitSlotsUpdated = (slots) => {
  if (!slots?.length) return;
  const payload = slots.map((s) => ({
    slotId:    s.slotId ?? s.id,
    date:      s.date,
    startTime: String(s.startTime ?? s.start_time).slice(0, 5),
    endTime:   String(s.endTime   ?? s.end_time).slice(0, 5),
    status:    s.status,
  }));
  emit("public:slots", "slots:batch", payload);
};

// ── Booking events ────────────────────────────────────────────

export const emitBookingNew = (booking) => {
  emit("admin", "booking:new", booking);
  emit("admin", "dashboard:refresh", {});
};

export const emitBookingUpdated = (id, displayId, status) => {
  emit("admin", "booking:updated", { id, displayId, status });
  emit("admin", "dashboard:refresh", {});
};

// ── Notification events ───────────────────────────────────────

/**
 * Push a freshly-created notification to every connected admin.
 * The client's useSocket listener for "notification:new" updates
 * the bell badge and prepends the item to the dropdown list.
 *
 * @param {object} notification — row returned by createNotification()
 */
export const emitNotification = (notification) => {
  emit("admin", "notification:new", notification);
};

// ── Waitlist events ───────────────────────────────────────────

export const emitWaitlistAvailable = (sessionId, slotInfo) => {
  emit(`user:${sessionId}`, "waitlist:available", slotInfo);
};