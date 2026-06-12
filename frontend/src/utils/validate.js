// src/utils/validate.js
import { z } from "zod";
import { nstDateStr } from "./nst.js";

export const VALID_SPORTS = ["basketball", "pickleball"];

// ── getToday() — always NST, never module-level constant ──────
// FIX 1: was new Date().toISOString().split("T")[0] — returns the UTC
//         date. Between 00:00 and 05:44 NST this is *yesterday*, causing
//         the bookingSchema to reject valid same-day bookings as "in the past".
// FIX 2: still computed at call time (not import time) so a tab open at
//         11:58 PM that submits at 12:01 AM always gets the fresh date.
export const getToday = () => nstDateStr(0);

export const validate = (schema, data) => {
  const result = schema.safeParse(data);
  return {
    success: result.success,
    data:    result.success ? result.data : null,
    error:   result.success ? null : result.error.format(),
  };
};

// ── Booking schema ─────────────────────────────────────────────
export const bookingSchema = z.object({
  name: z
    .string().min(2).max(80)
    .regex(/^[a-zA-Z\s'\-]+$/, "Name must contain only letters"),
  phone: z
    .string()
    .regex(/^\+?[\d\s\-]{7,20}$/, "Phone must be 7–20 digits"),
  email: z.string().email(),
  sport_type: z.enum(VALID_SPORTS),
  requested_date: z.string().refine(
    (date) => date >= getToday(),
    { message: "Date cannot be in the past" },
  ),
  requested_time: z.string().min(1),
  duration: z
    .string()
    .regex(/^\d+$/)
    .transform(Number)
    .refine((v) => v >= 1 && v <= 5, { message: "Duration must be 1–5 hours" }),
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