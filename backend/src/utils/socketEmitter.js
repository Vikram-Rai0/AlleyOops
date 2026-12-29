// Thin helper layer that controllers call after a successful DB mutation.
// Centralising event names here prevents typos between server and client.
//
// Event catalogue
// ───────────────
// TO "public:slots" room:
//   slot:updated   { slotId, date, startTime, endTime, status }
//   slots:batch    [{ slotId, date, startTime, endTime, status }, ...]
//
// TO "admin" room:
//   booking:new       full booking row
//   booking:updated   { id, displayId, status }
//   dashboard:refresh {}
//   notification:new  { id, type, title, message, is_read, metadata, created_at }
//
// TO "user:<sessionId>" room:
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

export const emitSlotsRefresh = () => {
  emit("public:slots", "slots:refresh", { reason: "slots_changed" });
  emit("admin", "dashboard:refresh", {});
};

export const emitCourtUpdated = (court) => {
  const payload = {
    id: court.id,
    courtName: court.court_name,
    sportType: court.sport_type,
    hourlyRate: court.hourly_rate,
    status: court.status,
  };
  emit("public:slots", "court:updated", payload);
  emit("admin", "court:updated", payload);
  emit("admin", "dashboard:refresh", {});
};

export const emitDashboardRefresh = () => {
  emit("admin", "dashboard:refresh", {});
};

// ── Booking events ────────────────────────────────────────────
export const emitBookingNew = (booking) => {
  emit("admin", "booking:new", booking);
  emit("admin", "dashboard:refresh", {});
};

export const emitBookingUpdated = (id, displayId, status, paymentStatus) => {
  const payload = {
    id,
    displayId,
    status,
    ...(paymentStatus ? { paymentStatus } : {}),
  };
  emit("admin", "booking:updated", payload);
  emit("public:slots", "booking:updated", payload);
  emit("admin", "dashboard:refresh", {});
};

// ── Notification events ───────────────────────────────────────
export const emitNotification = (notification) => {
  emit("admin", "notification:new", notification);
};

// ── Waitlist events ───────────────────────────────────────────
export const emitWaitlistAvailable = (sessionId, slotInfo) => {
  emit(`user:${sessionId}`, "waitlist:available", slotInfo);
};