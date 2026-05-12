// src/api/index.js
import api from "./client";

export const adminApi = {
  login:           (data)     => api.post("/admin/login", data),
  me:              ()         => api.get("/admin/me"),
  logout:          ()         => api.post("/admin/logout"),
  getBookings:     (params)   => api.get("/admin/bookings", { params }),
  approveBooking:  (id, data) => api.patch(`/admin/bookings/${id}/approve`, data),
  rejectBooking:   (id)       => api.patch(`/admin/bookings/${id}/reject`),
  completeBooking: (id)       => api.patch(`/admin/bookings/${id}/complete`),
  dashboard:       (params)   => api.get("/admin/dashboard", { params }),  // ← add this
};
// Single-court: no create. Only update + toggle.
export const courtApi = {
  getAll:  (params)   => api.get("/admin/courts", { params }),
  update:  (id, data) => api.patch(`/admin/courts/${id}`, data),
  toggle:  (id)       => api.patch(`/admin/courts/${id}/toggle-status`),
};

export const slotApi = {
  // Admin: slot instance list
  getAll:  (params) => api.get("/admin/slots", { params }),
  remove:  (id)     => api.delete(`/admin/slots/${id}`),

  // Admin: templates (time-only, no date)
  listTemplates:  ()     => api.get("/admin/slots/templates"),
  createTemplate: (data) => api.post("/admin/slots/template", data),
  deleteTemplate: (id)   => api.delete(`/admin/slots/template/${id}`),

  // Admin: toggle a specific date's instance (today or tomorrow)
  // data = { template_id, date }
  toggleInstance: (data) => api.patch("/admin/slots/toggle", data),
};

export const publicApi = {
  getCourts: (params) => api.get("/courts", { params }),

  // Returns { today: [...], tomorrow: [...] } — no params needed
  getSlots:  ()       => api.get("/slots"),

  createBooking: (data) => api.post("/bookings", data),
};