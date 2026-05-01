// src/validators/index.js
import Joi from "joi";

// ── Reusable atoms ────────────────────────────────────────────────────────────
const id     = Joi.number().integer().positive();
const sport  = Joi.string().valid("basketball", "pickleball");
const status = (values) => Joi.string().valid(...values);

// ── Auth ─────────────────────────────────────────────────────────────────────
export const registerSchema = Joi.object({
  username: Joi.string()
    .pattern(/^[a-zA-Z0-9_.-]{3,50}$/)
    .required()
    .messages({
      "string.pattern.base":
        "Username may only contain letters, numbers, underscores, dots and hyphens (3–50 chars).",
    }),
  // FIX 7: Policy matches authService.createAdmin — both now require min 12
  // chars plus uppercase, lowercase, digit, and special character.
  password: Joi.string()
    .min(12)
    .pattern(/[A-Z]/, "uppercase")
    .pattern(/[a-z]/, "lowercase")
    .pattern(/[0-9]/, "number")
    .pattern(/[^A-Za-z0-9]/, "special character")
    .required()
    .messages({
      "string.min": "Password must be at least 12 characters.",
      "string.pattern.name": "Password must include at least one {#name}.",
    }),
});

export const loginSchema = Joi.object({
  username: Joi.string().required(),
  password: Joi.string().required(),
});

// ── Public booking ────────────────────────────────────────────────────────────
export const createBookingSchema = Joi.object({
  // FIX 8: Original regex /^[a-zA-Z\s]{2,80}$/ rejected legitimate names
  // containing hyphens (Mary-Jane) or apostrophes (O'Brien). Updated to
  // allow those characters while still blocking most injection payloads.
  name: Joi.string()
    .pattern(/^[a-zA-Z\s'\-]{2,80}$/)
    .required()
    .messages({
      "string.pattern.base": "Name must be 2–80 letters, spaces, hyphens, or apostrophes.",
    }),
  phone: Joi.string()
    .pattern(/^\+?[\d\s\-]{7,20}$/)
    .required()
    .messages({
      "string.pattern.base": "Invalid phone number.",
    }),
  email: Joi.string()
    .email({ tlds: { allow: false } })
    .max(100)
    .required(),
  sport_type: sport.required(),
  requested_date: Joi.string()
    .pattern(/^\d{4}-\d{2}-\d{2}$/)
    .required()
    .messages({ "string.pattern.base": "Date must be YYYY-MM-DD." }),
  requested_time: Joi.string()
    .pattern(/^\d{2}:\d{2}(:\d{2})?$/)
    .required()
    .messages({ "string.pattern.base": "Time must be HH:MM or HH:MM:SS." }),
  duration: Joi.number().integer().min(1).max(5).required(),
  notes: Joi.string().max(240).allow("", null).optional(),
});

// ── Court ────────────────────────────────────────────────────────────────────
export const createCourtSchema = Joi.object({
  sport_type: sport.required(),
  court_name: Joi.string().min(2).max(100).required(),
  hourly_rate: Joi.number().positive().required(),
});

export const updateCourtSchema = Joi.object({
  court_name: Joi.string().min(2).max(100),
  hourly_rate: Joi.number().min(0),
  status: status(["active", "inactive"]),
})
  .min(1)
  .messages({ "object.min": "At least one field must be provided." });

// ── Time slot ─────────────────────────────────────────────────────────────────
export const createSlotSchema = Joi.object({
  court_id: id.required(),
  date: Joi.string()
    .pattern(/^\d{4}-\d{2}-\d{2}$/)
    .required(),
  start_time: Joi.string()
    .pattern(/^\d{2}:\d{2}(:\d{2})?$/)
    .required(),
  end_time: Joi.string()
    .pattern(/^\d{2}:\d{2}(:\d{2})?$/)
    .required(),
  status: status(["available", "booked", "blocked"]).default("available"),
});

// ── Booking actions ───────────────────────────────────────────────────────────
export const approveBookingSchema = Joi.object({
  court_id: id.required(),
});

// ── Generic validator middleware factory ─────────────────────────────────────
export const validate = (schema) => (req, res, next) => {
  const { error, value } = schema.validate(req.body, {
    abortEarly: false,
    stripUnknown: true,
  });

  if (error) {
    const messages = error.details.map((d) => d.message).join("; ");
    return res.status(400).json({
      success: false,
      message: messages,
      data: null,
      error: "VALIDATION_ERROR",
    });
  }

  req.body = value;
  next();
};