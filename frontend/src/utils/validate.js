import { z } from "zod";

export const VALID_SPORTS = ["basketball", "pickleball"];

// Common helpers
const today = new Date().toISOString().split("T")[0];

// ── Booking Schema ─────────────────────────────
export const bookingSchema = z.object({
  name: z
    .string()
    .min(2)
    .max(50)
    .regex(/^[a-zA-Z\s]+$/, "Name must contain only letters"),

  phone: z
    .string()
    .regex(/^\d{7,15}$/, "Phone must be 7–15 digits"),

  email: z.string().email(),

  sport_type: z.enum(VALID_SPORTS),

  requested_date: z
    .string()
    .refine((date) => date >= today, {
      message: "Date cannot be in the past",
    }),

  requested_time: z.string().min(1),

  duration: z
    .string()
    .regex(/^\d+$/)
    .transform(Number)
    .refine((val) => val >= 1 && val <= 5, {
      message: "Duration must be 1–5 hours",
    }),

  notes: z.string().max(500).optional(),
});

// ── Login Schema ─────────────────────────────
export const loginSchema = z.object({
  username: z.string().min(1),
  password: z.string().min(1),
});

// ── Court Schema ─────────────────────────────
export const courtSchema = z.object({
  sport_type: z.enum(VALID_SPORTS),
  court_name: z.string().min(2).max(100),
  hourly_rate: z
    .string()
    .regex(/^\d+(\.\d+)?$/)
    .transform(Number)
    .refine((val) => val >= 0 && val <= 100000),
});

// ── Slot Schema ─────────────────────────────
export const slotSchema = z
  .object({
    court_id: z.number(),
    date: z.string(),
    start_time: z.string(),
    end_time: z.string(),
  })
  .refine((data) => data.end_time > data.start_time, {
    message: "End time must be after start time",
    path: ["end_time"],
  });