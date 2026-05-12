// src/api/client.js
import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "/api",
  withCredentials: true,
  timeout: 15000,
});

// ── CSRF double-submit interceptor ────────────────────────────
// Lives here at module scope — registered exactly once, never ejected,
// not tied to any component lifecycle. Reads the csrf_token cookie
// (set by the server's attachCsrf middleware) and attaches it as a
// header on every mutating request.
const MUTATING = new Set(["post", "put", "patch", "delete"]);

const getCsrfToken = () => {
  const row = document.cookie.split("; ").find((r) => r.startsWith("csrf_token="));
  return row ? decodeURIComponent(row.split("=")[1]) : null;
};

api.interceptors.request.use((config) => {
  if (MUTATING.has(config.method?.toLowerCase())) {
    const token = getCsrfToken();
    if (token) config.headers["X-CSRF-Token"] = token;
  }
  return config;
});

// ── Response interceptor ──────────────────────────────────────
api.interceptors.response.use(
  (res) => res,
  (error) => {
    const isAuthCheck = error.config?.url?.includes("/admin/me");
    const status = error.response?.status;

    if (status === 401 && !isAuthCheck) {
      const onLoginPage = window.location.pathname.includes("/admin/login");
      if (!onLoginPage) {
        window.dispatchEvent(new Event("auth:expired"));
      }
    }

    return Promise.reject(error);
  }
);

// ── CSRF preflight ────────────────────────────────────────────
// The server sets the csrf_token cookie on any GET /api request.
// We fire one silent GET here so the cookie exists before the user
// submits the login form (which is the very first POST on the page).
api.get("/csrf-init").catch(() => {
  // Silently ignore — the endpoint may not exist yet; the session
  // middleware will set the cookie on the next real request regardless.
});

export default api;