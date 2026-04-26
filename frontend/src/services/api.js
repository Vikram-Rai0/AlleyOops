// services/api.js

import axios from "axios";

/* ─────────────────────────────────────────────
   AXIOS INSTANCE
───────────────────────────────────────────── */
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api",
  withCredentials: true,
  timeout: 15000,
  headers: {
    "Content-Type": "application/json",
  },
});

/* ─────────────────────────────────────────────
   COOKIE HELPER (for CSRF)
───────────────────────────────────────────── */
const getCookie = (name) => {
  return document.cookie
    .split("; ")
    .find((row) => row.startsWith(name + "="))
    ?.split("=")[1];
};

/* ─────────────────────────────────────────────
   REQUEST INTERCEPTOR (CSRF)
───────────────────────────────────────────── */
api.interceptors.request.use((config) => {
  const token = getCookie("csrf_token");

  if (token && ["post", "patch", "delete"].includes(config.method)) {
    config.headers["X-CSRF-Token"] = token;
  }

  return config;
});

/* ─────────────────────────────────────────────
   RESPONSE INTERCEPTOR (CLEAN)
───────────────────────────────────────────── */
api.interceptors.response.use(
  (res) => res,
  (error) => Promise.reject(error),
);

/* ─────────────────────────────────────────────
   SAFE ERROR MESSAGE
───────────────────────────────────────────── */
export const getErrorMessage = (error) => {
  return error?.response?.data?.message || "Something went wrong";
};

/* ─────────────────────────────────────────────
   PUBLIC APIs
───────────────────────────────────────────── */
export const apiFetchCourts = async (sport_type) => {
  const res = await api.get("/courts", {
    params: sport_type ? { sport_type } : {},
  });
  return res.data.courts;
};

export const apiFetchSlots = async (court_id, date) => {
  const res = await api.get("/slots", {
    params: { court_id, date },
  });
  return res.data.slots;
};

export const apiSubmitBooking = async (data) => {
  const res = await api.post("/bookings", data);
  return res.data;
};

/* ─────────────────────────────────────────────
   AUTH APIs
───────────────────────────────────────────── */
export const apiGetMe = async () => {
  const res = await api.get("/admin/me");
  return res.data;
};

export const apiAdminLogin = async (credentials) => {
  const res = await api.post("/admin/login", credentials);
  return res.data;
};

export const apiAdminLogout = async () => {
  await api.post("/admin/logout");
};

/* ─────────────────────────────────────────────
   ADMIN APIs
───────────────────────────────────────────── */
export const apiFetchAdminBookings = async (params) => {
  const res = await api.get("/admin/bookings", { params });
  return res.data;
};

export const apiApproveBooking = async (id, payload) => {
  const res = await api.patch(`/admin/bookings/${id}/approve`, payload);
  return res.data;
};

export const apiRejectBooking = async (id) => {
  const res = await api.patch(`/admin/bookings/${id}/reject`);
  return res.data;
};

export const apiCompleteBooking = async (id) => {
  const res = await api.patch(`/admin/bookings/${id}/complete`);
  return res.data;
};

export const apiFetchAdminCourts = async () => {
  const res = await api.get("/admin/courts");
  return res.data.courts;
};

export const apiCreateCourt = async (data) => {
  const res = await api.post("/admin/courts", data);
  return res.data;
};

export const apiUpdateCourt = async (id, data) => {
  const res = await api.patch(`/admin/courts/${id}`, data);
  return res.data;
};

export const apiFetchAdminSlots = async (court_id) => {
  const res = await api.get("/admin/slots", {
    params: court_id ? { court_id } : {},
  });
  return res.data.slots;
};

export const apiCreateSlot = async (data) => {
  const res = await api.post("/admin/slots", data);
  return res.data;
};

export const apiDeleteSlot = async (id) => {
  const res = await api.delete(`/admin/slots/${id}`);
  return res.data;
};

export default api;
