import Joi from "joi";

// ── Nepal Standard Time helpers ───────────────────────────────
// NST = UTC+05:45. No DST, ever.
// Compute the current date in NST regardless of the Node process TZ.
// We add 5h45m to UTC epoch, then read the UTC date fields — that gives
// us the NST calendar date without relying on TZ env being set.
const NST_OFFSET_MS = (5 * 60 + 45) * 60 * 1000; // 20700000 ms

function todayNST() {
  const nst = new Date(Date.now() + NST_OFFSET_MS);
  // Return a Date representing NST midnight expressed as a UTC timestamp.
  // This is what we compare against new Date('YYYY-MM-DD') which is also UTC midnight.
  return new Date(Date.UTC(nst.getUTCFullYear(), nst.getUTCMonth(), nst.getUTCDate()));
}

const id = Joi.number().integer().positive();
const sport = Joi.string().valid("basketball", "pickleball");
const status = (values) => Joi.string().valid(...values);

const calendarDate = Joi.string()
  .pattern(/^\d{4}-\d{2}-\d{2}$/)
  .custom((value, helpers) => {
    const d = new Date(value); // YYYY-MM-DD parses as UTC midnight per spec
    if (isNaN(d.getTime())) return helpers.error("any.invalid");
    if (d.toISOString().slice(0, 10) !== value) return helpers.error("any.invalid");

    // Reject past dates — compared against NST "today midnight" so a
    // Nepal user at 23:59 can still book for today, and the 00:00–05:44
    // window correctly rejects yesterday.
    const today = todayNST();
    if (d < today) return helpers.error("date.past");

    // Reject dates more than 30 days in the future
    const maxDate = new Date(today);
    maxDate.setUTCDate(maxDate.getUTCDate() + 30);
    if (d > maxDate) return helpers.error("date.tooFar");

    return value;
  })
  .messages({
    "string.pattern.base": "Date must be YYYY-MM-DD.",
    "any.invalid": "Date must be a valid calendar date.",
    "date.past": "Booking date cannot be in the past.",
    "date.tooFar": "Bookings can only be made up to 30 days in advance.",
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
      "string.min": "Password must be at least 12 characters.",
      "string.pattern.name": "Password must include at least one {#name}.",
    }),
});

export const loginSchema = Joi.object({
  username: Joi.string().trim().max(50).required(),
  password: Joi.string().max(200).required(), // max prevents bcrypt DoS on huge strings
});

const customerPhone = Joi.string()
  .trim()
  .pattern(/^(?:\+?977[-\s]?)?9[6-9]\d{8}$/)
  .required()
  .messages({
    "string.pattern.base": "Enter a valid Nepali mobile number.",
  });

export const customerOtpRequestSchema = Joi.object({
  phone: customerPhone,
});

export const customerOtpVerifySchema = Joi.object({
  phone: customerPhone,
  code: Joi.string()
    .pattern(/^\d{6}$/)
    .required()
    .messages({
      "string.pattern.base": "Enter the 6-digit verification code.",
    }),
});

// ── Public booking ────────────────────────────────────────────
export const createBookingSchema = Joi.object({
  name: Joi.string()
    .trim()
    .pattern(/^[\p{L}\s'\-]{2,80}$/u)  // Unicode letters — supports Nepali names
    .required()
    .messages({ "string.pattern.base": "Name must be 2–80 letters only." }),

  phone: Joi.string()
    .trim()
    .pattern(/^(\+977[-\s]?)?[9][6-9]\d{8}$/)  // Nepali mobile: 98xxxxxxxx / 97xxxxxxxx / +977-98xxxxxxxx
    .required()
    .messages({
      "string.pattern.base": "Please enter a valid Nepali mobile number (e.g. 98XXXXXXXX).",
    }),

  email: Joi.string()
    .trim()
    .lowercase()
    .email({ tlds: { allow: false } })
    .max(100)
    .allow("", null)
    .optional(),

  sport_type: sport.required(),
  court_id: id.optional(),
  expected_total: Joi.number().precision(2).min(0).max(500_000).required(),
  payment_method: Joi.string()
    .valid("esewa", "cash")
    .default("cash"),
  requested_date: calendarDate.required(),

  requested_time: Joi.string()
    .pattern(/^\d{2}:\d{2}(:\d{2})?$/)
    .custom((value, helpers) => {
      const [h, m] = value.split(":").map(Number);
      if (h < 0 || h > 23 || m < 0 || m > 59) return helpers.error("any.invalid");
      // Business hours: 7AM–10PM
      if (h < 7 || h >= 22) return helpers.error("time.outOfHours");
      return value;
    })
    .required()
    .messages({
      "string.pattern.base": "Time must be HH:MM or HH:MM:SS.",
      "any.invalid": "Invalid time value.",
      "time.outOfHours": "Bookings are only available between 7:00 AM and 10:00 PM.",
    }),

  duration: Joi.number()
    .integer()
    .min(1)
    .max(5)  // max 5 hours — prevents someone blocking a court all day
    .required()
    .messages({
      "number.min": "Minimum booking duration is 1 hour.",
      "number.max": "Maximum booking duration is 5 hours.",
    }),

  notes: Joi.string()
    .trim()
    .max(240)
    .pattern(/^[^<>{}]*$/)  // block HTML/script injection in notes
    .allow("", null)
    .optional()
    .messages({
      "string.pattern.base": "Notes contain invalid characters.",
    }),
});

// ── Court ─────────────────────────────────────────────────────
export const updateCourtSchema = Joi.object({
  court_name: Joi.string().trim().min(2).max(100),
  hourly_rate: Joi.number().precision(2).min(0).max(100_000),
  status: status(["active", "inactive"]),
}).min(1).messages({ "object.min": "At least one field must be provided." });

export const esewaVerifySchema = Joi.object({
  transaction_uuid: Joi.string()
    .guid({ version: ["uuidv4"] })
    .required(),
});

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
  date: calendarDate.required(),
});

// ── Booking actions ───────────────────────────────────────────
export const approveBookingSchema = Joi.object({
  court_id: id.required(),
});

// ── Generic validator middleware ──────────────────────────────
export const validate = (schema) => (req, res, next) => {
  const { error, value } = schema.validate(req.body, {
    abortEarly: false,
    stripUnknown: true,
    convert: true,  // coerce "1" → 1 for numeric fields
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

// ── Integer :id param guard ───────────────────────────────────
export const validateIntId = (req, res, next) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) {
    return res.status(400).json({
      success: false,
      message: "Invalid ID.",
      data: null,
      error: "INVALID_PARAM",
    });
  }
  req.params.id = id;
  next();
};