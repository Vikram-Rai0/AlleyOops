import Joi from "joi";

const id     = Joi.number().integer().positive();
const sport  = Joi.string().valid("basketball", "pickleball");
const status = (values) => Joi.string().valid(...values);

// ── Shared custom: validate an actual calendar date ───────────
// Rejects strings like "2024-13-45" that pass a simple regex but are
// not real calendar dates.
const calendarDate = Joi.string()
  .pattern(/^\d{4}-\d{2}-\d{2}$/)
  .custom((value, helpers) => {
    const d = new Date(value);
    if (isNaN(d.getTime())) return helpers.error("any.invalid");
    // JS silently rolls over invalid dates (e.g. Feb 30 → Mar 2)
    if (d.toISOString().slice(0, 10) !== value) return helpers.error("any.invalid");
    return value;
  })
  .messages({
    "string.pattern.base": "Date must be YYYY-MM-DD.",
    "any.invalid":         "Date must be a valid calendar date.",
  });

// ── Auth ──────────────────────────────────────────────────────
export const registerSchema = Joi.object({
  username: Joi.string().pattern(/^[a-zA-Z0-9_.-]{3,50}$/).required().messages({
    "string.pattern.base": "Username may only contain letters, numbers, underscores, dots and hyphens (3–50 chars).",
  }),
  password: Joi.string()
    .min(12)
    .pattern(/[A-Z]/, "uppercase")
    .pattern(/[a-z]/, "lowercase")
    .pattern(/[0-9]/, "number")
    .pattern(/[^A-Za-z0-9]/, "special character")
    .required()
    .messages({
      "string.min":          "Password must be at least 12 characters.",
      "string.pattern.name": "Password must include at least one {#name}.",
    }),
});

export const loginSchema = Joi.object({
  username: Joi.string().required(),
  password: Joi.string().required(),
});

// ── Public booking ────────────────────────────────────────────
export const createBookingSchema = Joi.object({
  name: Joi.string()
    .pattern(/^[a-zA-Z\s'\-]{2,80}$/)
    .required()
    .messages({ "string.pattern.base": "Name must be 2–80 letters only." }),
  phone: Joi.string()
    .pattern(/^[+0-9 ()\-]{7,25}$/)
    .required()
    .messages({ "string.pattern.base": "Invalid phone number." }),

  email: Joi.string().email({ tlds: { allow: false } }).max(100).allow("", null).optional(),

  sport_type:     sport.required(),
  requested_date: calendarDate.required(),
  requested_time: Joi.string().pattern(/^\d{2}:\d{2}(:\d{2})?$/).required()
    .messages({ "string.pattern.base": "Time must be HH:MM or HH:MM:SS." }),
  duration: Joi.number().integer().min(1).max(5).required(),
  notes:    Joi.string().max(240).allow("", null).optional(),
});

// ── Court ─────────────────────────────────────────────────────
export const updateCourtSchema = Joi.object({
  court_name:  Joi.string().min(2).max(100),
  hourly_rate: Joi.number().min(0),
  status:      status(["active", "inactive"]),
}).min(1).messages({ "object.min": "At least one field must be provided." });

// ── Slot template ─────────────────────────────────────────────
export const slotTemplateSchema = Joi.object({
  start_time: Joi.string().pattern(/^\d{2}:\d{2}(:\d{2})?$/).required()
    .messages({ "string.pattern.base": "start_time must be HH:MM or HH:MM:SS." }),
  end_time: Joi.string().pattern(/^\d{2}:\d{2}(:\d{2})?$/).required()
    .messages({ "string.pattern.base": "end_time must be HH:MM or HH:MM:SS." }),
}).custom((value, helpers) => {
  if (value.start_time >= value.end_time) return helpers.error("any.invalid");
  return value;
}).messages({ "any.invalid": "end_time must be after start_time." });

// ── Slot instance toggle ──────────────────────────────────────
export const toggleInstanceSchema = Joi.object({
  template_id: id.required(),
  date:        calendarDate.required(),
});

// ── Booking actions ───────────────────────────────────────────
export const approveBookingSchema = Joi.object({
  court_id: id.required(),
});

// ── Generic validator middleware ──────────────────────────────
export const validate = (schema) => (req, res, next) => {
  const { error, value } = schema.validate(req.body, {
    abortEarly:   false,
    stripUnknown: true,
  });
  if (error) {
    const messages = error.details.map((d) => d.message).join("; ");
    return res.status(400).json({
      success: false,
      message: messages,
      data:    null,
      error:   "VALIDATION_ERROR",
    });
  }
  req.body = value;
  next();
};

// ── Integer :id param guard ───────────────────────────────────
// Apply to any route with a numeric :id param.
// router.delete("/slots/:id", validateIntId, deleteSlot)
export const validateIntId = (req, res, next) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) {
    return res.status(400).json({
      success: false,
      message: "Invalid ID.",
      data:    null,
      error:   "INVALID_PARAM",
    });
  }
  req.params.id = id;
  next();
};