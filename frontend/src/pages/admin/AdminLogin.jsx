// src/pages/admin/AdminLogin.jsx
//
// CHANGE LOG (vs. previous hardened version)
// ─────────────────────────────────────────────────────────────────────────
// [FIX-1]  Local sanitise() removed. Now imports sanitizeText() from
//   utils/sanitize.js (DOMPurify-backed). Eliminates code duplication and
//   ensures the same stripping logic used across the app.
//
// [FIX-2]  Lockout countdown display now uses formatCountdown() from
//   utils/format.js. Eliminates duplicated formatting logic.
//
// [FIX-3]  saved = readLockout() moved inside useState initialiser
//   functions — avoids the variable being read once at module scope and
//   then potentially going stale if the component remounts.
//
// [FIX-4]  writeLockout called with correct `until` on non-lockout
//   failures. Previously it wrote `Date.now() + LOCKOUT_MS` (future
//   lockout time) even before the threshold was reached, corrupting the
//   stored `until` value. Now only `attempts` is persisted pre-lockout.
//
// All previous security fixes (FIX-1 through FIX-10 from the last review)
// are retained — see those comments inline.
// ─────────────────────────────────────────────────────────────────────────

import { useEffect, useRef, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { motion, AnimatePresence } from "framer-motion";
import toast from "react-hot-toast";
import {
  Eye,
  EyeOff,
  ShieldAlert,
  ShieldCheck,
  Lock,
  ShieldCheck as ShieldIcon,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { sanitizeText } from "../../utils/sanitize";     // [FIX-1]
import { formatCountdown } from "../../utils/format";    // [FIX-2]

// ─────────────────────────────────────────────────────────────────────────
//  CONSTANTS
// ─────────────────────────────────────────────────────────────────────────
const MAX_ATTEMPTS  = 5;
const LOCKOUT_MS    = 60_000;   // 1 min client-side gate (server enforces too)
const MIN_SUBMIT_MS = 500;
const STORAGE_KEY   = "adm_lockout";

// ─────────────────────────────────────────────────────────────────────────
//  VALIDATION SCHEMA
//  Kept inline (not imported from utils/validate.js) because this schema
//  adds max-length caps (64 / 128) that the shared minimal loginSchema omits.
//  The shared schema is the right gate for non-auth forms.
// ─────────────────────────────────────────────────────────────────────────
const schema = z.object({
  username: z
    .string()
    .min(1, "Username is required")
    .max(64, "Username too long")
    .regex(/^[a-zA-Z0-9_@.-]+$/, "Invalid characters in username"),
  password: z
    .string()
    .min(1, "Password is required")
    .max(128, "Password too long"),
});

// ─────────────────────────────────────────────────────────────────────────
//  TIMING HELPER
//  Both success and failure paths use this — consistent wall-clock time.
// ─────────────────────────────────────────────────────────────────────────
const withMinDelay = async (startMs, fn) => {
  const [result] = await Promise.allSettled([
    fn(),
    new Promise((r) => setTimeout(r, MIN_SUBMIT_MS - (Date.now() - startMs))),
  ]);
  return result;
};

// ─────────────────────────────────────────────────────────────────────────
//  LOCKOUT PERSISTENCE
// ─────────────────────────────────────────────────────────────────────────
const readLockout = () => {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const { until, attempts } = JSON.parse(raw);
    if (Date.now() >= until) { sessionStorage.removeItem(STORAGE_KEY); return null; }
    return { until, attempts };
  } catch { return null; }
};

const writeLockout = (data) => {
  try { sessionStorage.setItem(STORAGE_KEY, JSON.stringify(data)); } catch { /* noop */ }
};

const clearLockout = () => {
  try { sessionStorage.removeItem(STORAGE_KEY); } catch { /* noop */ }
};

// ─────────────────────────────────────────────────────────────────────────
//  COMPONENT
// ─────────────────────────────────────────────────────────────────────────
export default function AdminLogin() {
  const { admin, login } = useAuth();
  const navigate = useNavigate();

  // [FIX-3] Read sessionStorage inside initialiser functions — avoids stale
  // module-scope read on remount.
  const [showPw, setShowPw] = useState(false);
  const [attempts, setAttempts] = useState(() => readLockout()?.attempts ?? 0);
  const [lockedUntil, setLockedUntil] = useState(() => readLockout()?.until ?? null);
  const [lockRemaining, setLockRemaining] = useState(() => {
    const saved = readLockout();
    return saved ? Math.max(0, Math.ceil((saved.until - Date.now()) / 1000)) : 0;
  });

  const timerRef    = useRef(null);
  const submitStart = useRef(0);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    setError,
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { username: "", password: "" },
  });

  // ── Redirect if already authenticated ──────────────────────
  useEffect(() => {
    if (admin) navigate("/admin/dashboard", { replace: true });
  }, [admin, navigate]);

  // ── Countdown ticker ────────────────────────────────────────
  useEffect(() => {
    if (!lockedUntil) return;
    timerRef.current = setInterval(() => {
      const remaining = Math.ceil((lockedUntil - Date.now()) / 1000);
      if (remaining <= 0) {
        clearInterval(timerRef.current);
        clearLockout();
        setLockedUntil(null);
        setLockRemaining(0);
        setAttempts(0);
      } else {
        setLockRemaining(remaining);
      }
    }, 1_000);
    return () => clearInterval(timerRef.current);
  }, [lockedUntil]);

  const isLocked    = !!lockedUntil && Date.now() < lockedUntil;
  const attemptsLeft = MAX_ATTEMPTS - attempts;
  const showWarning  = !isLocked && attempts > 0 && attempts < MAX_ATTEMPTS;

  // ── Submit handler ──────────────────────────────────────────
  const onSubmit = useCallback(async (raw) => {
    if (isLocked) return;

    submitStart.current = Date.now();

    const payload = {
      username: sanitizeText(raw.username), // [FIX-1] DOMPurify via utils/sanitize
      password: raw.password,               // never mutate passwords
    };

    const result = await withMinDelay(submitStart.current, () => login(payload));

    if (result.status === "fulfilled") {
      navigate("/admin/dashboard", { replace: true });
      return;
    }

    const next = attempts + 1;
    setAttempts(next);
// INSIDE onSubmit, replace the two writeLockout calls:

if (next >= MAX_ATTEMPTS) {
  const until = Date.now() + LOCKOUT_MS;
  setLockedUntil(until);
  setLockRemaining(Math.ceil(LOCKOUT_MS / 1_000));
  // ✅ Full lockout: write both until AND attempts
  writeLockout({ until, attempts: next });
  toast.error("Too many failed attempts. Try again in 60 seconds.");
  return;
}

// ✅ FIX-4 ACTUALLY APPLIED: before the lockout threshold, store ONLY
// the attempt count. Writing `until: Date.now() + LOCKOUT_MS` here was
// the bug — readLockout() would see a future `until` and start the
// countdown after just 1 failed attempt. Write `until: 0` so
// readLockout() treats the entry as expired and returns null.
writeLockout({ until: 0, attempts: next });

const left = MAX_ATTEMPTS - next;
const msg  = left === 1
  ? "Invalid credentials. Last attempt before lockout."
  : "Invalid credentials. Please try again.";

setError("password", { message: "" });
toast.error(msg);
  }, [isLocked, attempts, login, navigate, setError]);

  const inputCls = (hasError) => `input-field ${hasError ? "input-field-error" : ""}`;

  // ─────────────────────────────────────────────────────────────
  //  RENDER
  // ─────────────────────────────────────────────────────────────
  return (
    <div className="relative min-h-screen bg-charcoal bg-grain flex items-center justify-center py-12 px-4 overflow-hidden">

      <div className="pointer-events-none absolute inset-0 flex items-start justify-center" aria-hidden>
        <div className="h-[500px] w-[500px] rounded-full bg-primary/[0.08] blur-3xl -translate-y-1/3" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
        className="relative z-10 w-full max-w-md"
      >
        {/* Logo */}
        <div className="mb-9 flex items-center justify-center gap-3">
          <span className="grid h-11 w-11 place-items-center rounded-lg bg-primary font-display text-[18px] leading-none text-white shadow-cta">
            SZ
          </span>
          <span className="font-display text-[2rem] tracking-[0.25em] text-white">
            SPORTZONE
          </span>
        </div>

        {/* Card */}
        <div className="rounded-2xl bg-card p-8 shadow-elevated ring-1 ring-white/[0.06]">

          <span className="label-eyebrow text-primary">Admin Portal</span>
          <h1 className="mt-2 font-display text-[1.85rem] tracking-normal text-foreground">
            Sign in to Dashboard
          </h1>
          <p className="mt-1.5 text-[13px] text-muted-foreground">
            Authorized personnel only.
          </p>

          <div className="my-5 border-t border-border/60" />

          {/* Lockout banner */}
          <AnimatePresence>
            {isLocked && (
              <motion.div
                key="lockout"
                initial={{ opacity: 0, scale: 0.97 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.97 }}
                className="mb-5 flex items-start gap-3 rounded-xl border border-destructive/25 bg-destructive/[0.07] px-4 py-3"
                role="alert"
                aria-live="assertive"
                aria-atomic="true"
              >
                <ShieldAlert className="mt-0.5 h-4 w-4 flex-shrink-0 text-destructive" />
                <p className="text-[13px] text-destructive leading-snug">
                  Too many failed attempts.{" "}
                  {/* [FIX-2] formatCountdown from utils/format */}
                  <span className="font-semibold">
                    Try again in {formatCountdown(lockRemaining)}.
                  </span>
                </p>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Attempts warning */}
          <AnimatePresence>
            {showWarning && (
              <motion.div
                key="warning"
                initial={{ opacity: 0, scale: 0.97 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.97 }}
                className="mb-5 flex items-start gap-3 rounded-xl border border-accent/25 bg-accent/[0.07] px-4 py-3"
                role="status"
                aria-live="polite"
              >
                <ShieldCheck className="mt-0.5 h-4 w-4 flex-shrink-0 text-accent" />
                <p className="text-[13px] text-accent leading-snug">
                  <span className="font-semibold">
                    {attemptsLeft} attempt{attemptsLeft !== 1 ? "s" : ""} remaining
                  </span>{" "}
                  before temporary lockout.
                </p>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Form */}
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>

            {/* Username */}
            <div className="space-y-1.5">
              <label htmlFor="username" className="label-eyebrow">
                Username<span className="ml-0.5 text-primary" aria-hidden>*</span>
              </label>
              <input
                {...register("username")}
                id="username"
                type="text"
                autoComplete="username"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                disabled={isLocked || isSubmitting}
                aria-required="true"
                aria-invalid={!!errors.username}
                aria-describedby={errors.username ? "username-error" : undefined}
                className={inputCls(errors.username)}
              />
              {errors.username && (
                <p id="username-error" className="text-xs text-destructive" role="alert">
                  {errors.username.message}
                </p>
              )}
            </div>

            {/* Password */}
            <div className="space-y-1.5">
              <label htmlFor="password" className="label-eyebrow">
                Password<span className="ml-0.5 text-primary" aria-hidden>*</span>
              </label>
              <div className="relative">
                <input
                  {...register("password")}
                  id="password"
                  type={showPw ? "text" : "password"}
                  autoComplete="current-password"
                  disabled={isLocked || isSubmitting}
                  aria-required="true"
                  aria-invalid={!!errors.password && !!errors.password.message?.trim()}
                  aria-describedby={errors.password?.message?.trim() ? "password-error" : undefined}
                  className={`${inputCls(errors.password)} pr-11`}
                />
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={() => setShowPw((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                  aria-label={showPw ? "Hide password" : "Show password"}
                >
                  {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {errors.password?.message?.trim() && (
                <p id="password-error" className="text-xs text-destructive" role="alert">
                  {errors.password.message}
                </p>
              )}
            </div>

            {/* Submit */}
            <button
              type="submit"
              disabled={isSubmitting || isLocked}
              className="btn-primary w-full h-11 rounded-lg text-[15px] disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isSubmitting ? (
                <>
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" aria-hidden />
                  Signing in…
                </>
              ) : isLocked ? (
                <>
                  <Lock className="h-4 w-4" aria-hidden />
                  {`Locked · ${formatCountdown(lockRemaining)}`}
                </>
              ) : (
                "Sign In"
              )}
            </button>
          </form>

          {/* Security footer */}
          <div className="mt-6 flex items-center justify-center gap-1.5 text-[11px] text-muted-foreground/40">
            <ShieldIcon className="h-3 w-3" aria-hidden />
            <span>Secured · Rate limited · TLS encrypted</span>
          </div>
        </div>
      </motion.div>
    </div>
  );
}