// src/api/index.js
import api, { ensureCsrfToken } from "./client";

export const adminApi = {
  login: (data) => api.post("/admin/login", data),
  register: (data, bootstrapToken) =>
    api.post("/admin/register", data, {
      headers: { "X-Admin-Bootstrap-Token": bootstrapToken },
    }),
  me: () => api.get("/admin/me"),
  logout: () => api.post("/admin/logout"),
  getBookings: (params) => api.get("/admin/bookings", { params }),
  approveBooking: (id, data) => api.patch(`/admin/bookings/${id}/approve`, data),
  rejectBooking: (id) => api.patch(`/admin/bookings/${id}/reject`),
  unrejectBooking: (id) => api.patch(`/admin/bookings/${id}/unreject`),
  unconfirmBooking: (id) => api.patch(`/admin/bookings/${id}/unconfirm`),
  completeBooking: (id) => api.patch(`/admin/bookings/${id}/complete`),
  markCashPaymentPaid: (id) => api.patch(`/admin/bookings/${id}/mark-paid`),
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
  createTemplate: (d) => api.post("/admin/slots/template", d),
  deleteTemplate: (id) => api.delete(`/admin/slots/template/${id}`),
  toggleInstance: (data) => api.patch("/admin/slots/toggle", data),
};

export const publicApi = {
  getCourts: (params) => api.get("/courts", { params }),
  getSlots: (params) => api.get("/slots", { params }),
  getBookingStatus: (id) => api.get(`/bookings/${id}/status`),
  createBooking: (data) => api.post("/bookings", data),
  verifyEsewaPayment: async (transaction_uuid) => {
    await ensureCsrfToken();
    return api.post("/payments/esewa/verify", { transaction_uuid });
  },
};

export const customerApi = {
  me: () => api.get("/customer/me"),
  requestOtp: (data) => api.post("/customer/otp", data),
  verifyOtp: (data) => api.post("/customer/verify", data),
  logout: () => api.post("/customer/logout"),
};

export const notificationApi = {
  getAll: (params) => api.get("/admin/notifications", { params }),

  // Returns { data: { data: { unreadCount: N } } }
  // Route must be registered BEFORE /:id/read to avoid collision
  getUnreadCount: () => api.get("/admin/notifications/unread-count"),

  markRead: (id) => api.patch(`/admin/notifications/${id}/read`),
  markAllRead: () => api.patch("/admin/notifications/read-all"),
};

export const pushApi = {
  getVapidKey: () => api.get("/admin/vapid-key"),
  subscribe: (sub) => api.post("/admin/push-subscribe", sub),
  unsubscribe: (endpoint) => api.delete("/admin/push-subscribe", { data: { endpoint } }),
};

export const galleryApi = {
  getSportMedia:  (category) => api.get("/gallery/sports", { params: { category } }),
  getEventMedia:  ()         => api.get("/gallery/events"),

  getAdminSportMedia:  (category) => api.get("/admin/gallery/sports", { params: { category } }),
  getAdminEventMedia:  ()         => api.get("/admin/gallery/events"),

  uploadSportMedia: (formData, onUploadProgress) =>
    api.post("/admin/gallery/sports", formData, { onUploadProgress }),

  uploadEventMedia: (formData, onUploadProgress) =>
    api.post("/admin/gallery/events", formData, { onUploadProgress }),

  deleteSportMedia: (id) => api.delete(`/admin/gallery/sports/${id}`),
  deleteEventMedia: (id) => api.delete(`/admin/gallery/events/${id}`),
};