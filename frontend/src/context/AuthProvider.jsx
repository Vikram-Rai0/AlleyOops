// src/context/AuthProvider.jsx
import {
  useState, useEffect,
  useMemo, useCallback, useRef,
} from "react";
import { useNavigate } from "react-router-dom";
import { adminApi } from "../api/index";
import { AuthCtx } from "./AuthContext";

const LOCKOUT_KEY = "adm_lockout";

export function AuthProvider({ children }) {
  const [admin,    setAdmin]   = useState(null);
  const [loading,  setLoading] = useState(true);
  const navigate   = useNavigate();
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => { mountedRef.current = false; };
  }, []);

  // Listen for auth:expired dispatched by client.js response interceptor
  useEffect(() => {
    const onExpired = () => {
      if (!mountedRef.current) return;
      setAdmin(null);
      try { sessionStorage.removeItem(LOCKOUT_KEY); } catch { /* noop */ }
      navigate("/admin/login", { replace: true });
    };
    window.addEventListener("auth:expired", onExpired);
    return () => window.removeEventListener("auth:expired", onExpired);
  }, [navigate]);

  // Initial session hydration
  useEffect(() => {
    adminApi
      .me()
      .then((r) => { if (mountedRef.current) setAdmin(r.data.data); })
      .catch(() => { if (mountedRef.current) setAdmin(null); })
      .finally(() => { if (mountedRef.current) setLoading(false); });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const login = useCallback(async (creds) => {
    const r = await adminApi.login(creds);
    setAdmin(r.data.data);
    return r.data;
  }, []);

  const logout = useCallback(async () => {
    try { await adminApi.logout(); } catch { /* swallow */ }
    finally {
      setAdmin(null);
      try { sessionStorage.removeItem(LOCKOUT_KEY); } catch { /* noop */ }
      navigate("/admin/login", { replace: true });
    }
  }, [navigate]);

  const value = useMemo(
    () => ({ admin, loading, login, logout }),
    [admin, loading, login, logout],
  );

  return <AuthCtx.Provider value={value}>{children}</AuthCtx.Provider>;
}
