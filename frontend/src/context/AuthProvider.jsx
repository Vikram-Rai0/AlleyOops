// src/context/AuthProvider.jsx
import { useState, useEffect, useMemo, useCallback, useRef } from "react";
import { useNavigate }                                        from "react-router-dom";
import { adminApi }                                           from "../api/index";
import { clearCsrfToken, ensureCsrfToken }                      from "../api/client";
import { AuthCtx }                                           from "./AuthContext";
import { connectSocket, disconnectSocket }                   from "../hooks/useSocket";

const LOCKOUT_KEY = "adm_lockout";

export function AuthProvider({ children }) {
  const [admin,   setAdmin]   = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate   = useNavigate();
  const mountedRef = useRef(true);

  // Track mount state so async callbacks never update unmounted state.
  useEffect(() => {
    mountedRef.current = true;
    return () => { mountedRef.current = false; };
  }, []);

  // ── Global session-expiry event ──────────────────────────────
  // Fired by api/client.js when any non-/me request returns 401.
  // Guard: only redirect if we thought we were logged in.
  useEffect(() => {
    const onExpired = () => {
      if (!mountedRef.current) return;
      setAdmin((prev) => {
        if (!prev) return prev; // already logged out — skip navigation
        disconnectSocket();
        try { sessionStorage.removeItem(LOCKOUT_KEY); } catch { /* Storage can be unavailable. */ }
        // Schedule navigation after the current render cycle
        setTimeout(() => navigate("/admin/login", { replace: true }), 0);
        return null;
      });
    };
    window.addEventListener("auth:expired", onExpired);
    return () => window.removeEventListener("auth:expired", onExpired);
  }, [navigate]);

  // ── Session check on first mount ─────────────────────────────
  useEffect(() => {
    ensureCsrfToken()
      .catch(() => {})
      .then(() => adminApi.me())
      .then((r) => {
        if (!mountedRef.current) return;
        const data = r.data?.data ?? null;
        setAdmin(data);
        if (data) connectSocket();
      })
      .catch(() => {
        if (mountedRef.current) setAdmin(null);
      })
      .finally(() => {
        if (mountedRef.current) setLoading(false);
      });
  }, []);

  // ── login ─────────────────────────────────────────────────────
  const login = useCallback(async (creds) => {
    await ensureCsrfToken().catch(() => {});
    const r = await adminApi.login(creds);
    // Defensive: support both { data: adminObj } and { data: { admin: … } }
    const adminData = r.data?.data ?? null;
    if (!adminData) {
      throw Object.assign(new Error("Login response missing admin data."), {
        statusCode: 500,
      });
    }
    if (mountedRef.current) {
      setAdmin(adminData);
      // Connect socket AFTER admin state is confirmed — the session
      // cookie is now set in the browser so the handshake will be
      // authenticated and the server will add this socket to "admin" room.
      connectSocket();
    }
    return adminData;
  }, []);

  // ── logout ────────────────────────────────────────────────────
  const logout = useCallback(async () => {
    // Disconnect before the session is destroyed on the server so the
    // socket's final disconnect event is clean.
    disconnectSocket();
    try { await adminApi.logout(); } catch { /* Clear local auth state even if the server call fails. */ }
    clearCsrfToken();
    if (mountedRef.current) {
      setAdmin(null);
      try { sessionStorage.removeItem(LOCKOUT_KEY); } catch { /* Storage can be unavailable. */ }
      navigate("/admin/login", { replace: true });
    }
  }, [navigate]);

  const value = useMemo(
    () => ({ admin, loading, login, logout }),
    [admin, loading, login, logout],
  );

  return <AuthCtx.Provider value={value}>{children}</AuthCtx.Provider>;
}