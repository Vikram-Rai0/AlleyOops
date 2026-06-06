// src/api/index.js
import api from "./client";

export const adminApi = {
  login: (data) => api.post("/admin/login", data),
  me: () => api.get("/admin/me"),
  logout: () => api.post("/admin/logout"),
  getBookings: (params) => api.get("/admin/bookings", { params }),
  approveBooking: (id, data) => api.patch(`/admin/bookings/${id}/approve`, data),
  rejectBooking: (id) => api.patch(`/admin/bookings/${id}/reject`),
  unrejectBooking: (id) => api.patch(`/admin/bookings/${id}/unreject`),
  unconfirmBooking: (id) => api.patch(`/admin/bookings/${id}/unconfirm`),
  completeBooking: (id) => api.patch(`/admin/bookings/${id}/complete`),
  dashboard: (params) => api.get("/admin/dashboard", { params }),
};

export const courtApi = {
  getAll: (params) => api.get("/admin/courts", { params }),
  update: (id, data) => api.patch(`/admin/courts/${id}`, data),
  toggle: (id) => api.patch(`/admin/courts/${id}/toggle-status`),
};

export const slotApi = {
  getAll: (params) => api.get("/admin/slots", { params }),
  remove: (id) => api.delete(`/admin/slots/${id}`),
  listTemplates: () => api.get("/admin/slots/templates"),
  createTemplate: (data) => api.post("/admin/slots/template", data),
  deleteTemplate: (id) => api.delete(`/admin/slots/template/${id}`),
  toggleInstance: (data) => api.patch("/admin/slots/toggle", data),
};

export const publicApi = {
  getCsrf: () => api.get("/csrf-init"),   
  getCourts: (params) => api.get("/courts", { params }),
  getSlots: () => api.get("/slots"),
  createBooking: (data) => api.post("/bookings", data),
};

export const notificationApi = {
  getUnreadCount: () => api.get("/admin/notifications/unread-count"),
  getAll: (params) => api.get("/admin/notifications", { params }),

  // Mark a single notification read
  markRead: (id) => api.patch(`/admin/notifications/${id}/read`),

  // Mark every unread notification read
  markAllRead: () => api.patch("/admin/notifications/read-all"),
};


export const pushApi = {
  getVapidKey:  ()         => api.get("/admin/vapid-key"),
  subscribe:    (sub)      => api.post("/admin/push-subscribe", sub),
  unsubscribe:  (endpoint) => api.delete("/admin/push-subscribe", { data: { endpoint } }),
};