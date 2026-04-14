// services/api.js
// 🚀 Enterprise-grade Axios API Layer

import axios from 'axios';

// ─────────────────────────────────────────────
// ENV CONFIG
// ─────────────────────────────────────────────
const BASE_URL = import.meta.env.VITE_API_URL ?? '/api';

// ─────────────────────────────────────────────
// AXIOS INSTANCE
// ─────────────────────────────────────────────
const api = axios.create({
  baseURL: BASE_URL,
  timeout: 15000,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

// ─────────────────────────────────────────────
// COOKIE HELPER (SAFE)
// ─────────────────────────────────────────────
const getCookie = (name) => {
  return document.cookie
    .split(';')
    .map((c) => c.trim())
    .find((c) => c.startsWith(name + '='))?.split('=')[1];
};

// ─────────────────────────────────────────────
// REQUEST INTERCEPTOR (CSRF)
// ─────────────────────────────────────────────
api.interceptors.request.use(
  (config) => {
    const csrfToken = getCookie('csrf_token');
    if (csrfToken) {
      config.headers['X-CSRF-Token'] = csrfToken;
    }

    return config;
  },
  (error) => Promise.reject(error)
);

// ─────────────────────────────────────────────
// RESPONSE INTERCEPTOR
// ─────────────────────────────────────────────
api.interceptors.response.use(
  (response) => response,
  (error) => {
    // 🔴 NETWORK ERROR
    if (!error.response) {
      console.error('Network error:', error.message);
      alert('Network error. Please check your connection.');
      return Promise.reject(error);
    }

    // ⏱ TIMEOUT ERROR
    if (error.code === 'ECONNABORTED') {
      alert('Request timed out. Please try again.');
      return Promise.reject(error);
    }

    // 🔐 AUTH ERROR
    const isLoginPage = window.location.pathname.includes('/admin/login');

    if (error.response.status === 401 && !isLoginPage) {
      window.location.href = '/admin/login?reason=session_expired';
    }

    return Promise.reject(error);
  }
);

// ─────────────────────────────────────────────
// SAFE ERROR MESSAGE
// ─────────────────────────────────────────────
export const getErrorMessage = (
  error,
  fallback = 'Something went wrong.'
) => {
  if (axios.isAxiosError(error)) {
    const msg = error.response?.data?.message;
    if (typeof msg === 'string' && msg.length < 300) {
      return msg;
    }
  }
  return fallback;
};

// ─────────────────────────────────────────────
// REQUEST WRAPPER (REUSABLE)
// ─────────────────────────────────────────────
const request = async (fn) => {
  try {
    const res = await fn();
    return res.data;
  } catch (error) {
    throw new Error(getErrorMessage(error));
  }
};

// ─────────────────────────────────────────────
// ABORT CONTROLLER (CANCELLATION)
// ─────────────────────────────────────────────
export const createAbortController = () => {
  const controller = new AbortController();
  return {
    signal: controller.signal,
    cancel: () => controller.abort(),
  };
};

// ─────────────────────────────────────────────
// PUBLIC API
// ─────────────────────────────────────────────

export const apiFetchCourts = (sport_type, options = {}) =>
  request(() =>
    api.get('/courts', {
      params: sport_type ? { sport_type } : {},
      signal: options.signal,
    })
  ).then((data) => data.courts);

export const apiFetchSlots = (court_id, date, options = {}) =>
  request(() =>
    api.get('/slots', {
      params: { court_id, date },
      signal: options.signal,
    })
  ).then((data) => data.slots);

export const apiSubmitBooking = (data) =>
  request(() => api.post('/bookings', data));

// ─────────────────────────────────────────────
// ADMIN AUTH
// ─────────────────────────────────────────────

export const apiAdminLogin = (credentials) =>
  request(() => api.post('/admin/login', credentials));

export const apiAdminLogout = () =>
  request(() => api.post('/admin/logout'));

// ─────────────────────────────────────────────
// ADMIN BOOKINGS
// ─────────────────────────────────────────────

export const apiFetchAdminBookings = (params) =>
  request(() => api.get('/admin/bookings', { params }));

export const apiApproveBooking = (id, payload) =>
  request(() => api.patch(`/admin/bookings/${id}/approve`, payload));

export const apiRejectBooking = (id) =>
  request(() => api.patch(`/admin/bookings/${id}/reject`));

export const apiCompleteBooking = (id) =>
  request(() => api.patch(`/admin/bookings/${id}/complete`));

// ─────────────────────────────────────────────
// ADMIN COURTS
// ─────────────────────────────────────────────

export const apiFetchAdminCourts = () =>
  request(() => api.get('/admin/courts')).then((d) => d.courts);

export const apiCreateCourt = (data) =>
  request(() => api.post('/admin/courts', data));

export const apiUpdateCourt = (id, data) =>
  request(() => api.patch(`/admin/courts/${id}`, data));

// ─────────────────────────────────────────────
// ADMIN SLOTS
// ─────────────────────────────────────────────

export const apiFetchAdminSlots = (court_id) =>
  request(() =>
    api.get('/admin/slots', {
      params: court_id ? { court_id } : {},
    })
  ).then((d) => d.slots);

export const apiCreateSlot = (data) =>
  request(() => api.post('/admin/slots', data));

export const apiDeleteSlot = (id) =>
  request(() => api.delete(`/admin/slots/${id}`));

// ─────────────────────────────────────────────
// EXPORT
// ─────────────────────────────────────────────
export default api;