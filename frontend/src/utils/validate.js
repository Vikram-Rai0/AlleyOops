// src/utils/validate.js
import { z } from "zod";

export const VALID_SPORTS = ["basketball", "pickleball"];

// ── today() as a function — never a module-level constant ──────
// Module-level date constants freeze at import time. If the tab is open
// at 11:58 PM and the user submits at 12:01 AM, the stale constant
// would reject a valid future date. Always compute at call time.
export const getToday = () => new Date().toISOString().split("T")[0];

export const validate = (schema, data) => {
  const result = schema.safeParse(data);
  return {
    success: result.success,
    data:    result.success ? result.data : null,
    error:   result.success ? null : result.error.format(),
  };
};

// ── Booking schema ─────────────────────────────────────────────
// phone and notes limits now match backend Joi validators exactly.
export const bookingSchema = z.object({
  name: z
    .string().min(2).max(80)
    .regex(/^[a-zA-Z\s'\-]+$/, "Name must contain only letters"),
  // Match backend: /^\+?[\d\s\-]{7,20}$/ — allow +, spaces, dashes
  phone: z
    .string()
    .regex(/^\+?[\d\s\-]{7,20}$/, "Phone must be 7–20 digits"),
  email: z.string().email(),
  sport_type: z.enum(VALID_SPORTS),
  // Compute today at parse time, not import time
  requested_date: z.string().refine(
    (date) => date >= getToday(),
    { message: "Date cannot be in the past" }
  ),
  requested_time: z.string().min(1),
  duration: z
    .string()
    .regex(/^\d+$/)
    .transform(Number)
    .refine((v) => v >= 1 && v <= 5, { message: "Duration must be 1–5 hours" }),
  // Match backend Joi: max 240 (was 500 here — mismatch)
  notes: z.string().max(240).optional(),
});

export const loginSchema = z.object({
  username: z.string().min(1),
  password: z.string().min(1),
});

export const courtSchema = z.object({
  sport_type:  z.enum(VALID_SPORTS),
  court_name:  z.string().min(2).max(100),
  hourly_rate: z
    .string()
    .regex(/^\d+(\.\d+)?$/)
    .transform(Number)
    .refine((v) => v >= 0 && v <= 100_000),
});

export const slotSchema = z
  .object({
    court_id:   z.number(),
    date:       z.string(),
    start_time: z.string(),
    end_time:   z.string(),
  })
  .refine((d) => d.end_time > d.start_time, {
    message: "End time must be after start time",
    path:    ["end_time"],
  });