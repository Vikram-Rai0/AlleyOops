// src/api/client.js
import axios from "axios";

// ── Stale cookie cleanup (one-time, safe to keep) ─────────────
// Force-expires a legacy session_id that was set with Path=/api by an
// older version of the server. The current cookie has Path=/ so this
// does not touch it.
document.cookie =
  "session_id=; Path=/api; Expires=Thu, 01 Jan 1970 00:00:00 GMT; SameSite=Strict";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "/api",
  withCredentials: true,
  timeout: 15_000,
});

// ── CSRF double-submit interceptor ────────────────────────────
const MUTATING = new Set(["post", "put", "patch", "delete"]);

const getCsrfToken = () => {
  const row = document.cookie
    .split("; ")
    .find((r) => r.startsWith("csrf_token="));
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
    const status = error.response?.status;
    const isAuthCheck = error.config?.url?.includes("/admin/me");
    // Only dispatch auth:expired for 401s on non-auth-check requests,
    // and only when the browser is not already on the login page.
    if (status === 401 && !isAuthCheck) {
      const onLoginPage = window.location.pathname.includes("/admin/login");
      if (!onLoginPage) {
        window.dispatchEvent(new Event("auth:expired"));
      }
    }
    return Promise.reject(error);
  },
);

// ── CSRF preflight ────────────────────────────────────────────
// REMOVED the module-scope api.get("/csrf-init") call.
// That side effect fired on every import of this module (including
// hot-reloads in dev) and created a race between the CSRF-init GET
// and the /admin/login POST, sometimes delivering a stale session
// cookie to the login request.
//
// The session middleware sets the csrf_token cookie on the /admin/me
// GET that AuthProvider fires on mount, which is the first real
// authenticated request anyway. No separate preflight is needed.

export default api;

// ── Named export for consumers that need the raw instance ─────
export { api };