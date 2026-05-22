import xss from "xss";

const deepSanitize = (obj) => {
  if (typeof obj === "string") return xss(obj);
  if (Array.isArray(obj))      return obj.map(deepSanitize);
  if (obj !== null && typeof obj === "object") {
    const out = {};
    for (const key of Object.keys(obj)) out[key] = deepSanitize(obj[key]);
    return out;
  }
  return obj;
};

// Fields that must NEVER be XSS-sanitized — encoding special chars
// (e.g. & → &amp;) breaks password verification.
const UNSANITIZED_FIELDS = new Set(["password", "currentPassword", "newPassword"]);

const sanitizeSafe = (obj, depth = 0) => {
  if (depth > 0) return deepSanitize(obj);
  if (typeof obj === "string") return xss(obj);
  if (Array.isArray(obj))      return obj.map(deepSanitize);
  if (obj !== null && typeof obj === "object") {
    const out = {};
    for (const key of Object.keys(obj)) {
      out[key] = UNSANITIZED_FIELDS.has(key) ? obj[key] : deepSanitize(obj[key]);
    }
    return out;
  }
  return obj;
};

export const sanitizeBody = (req, res, next) => {
  if (req.body)   req.body   = sanitizeSafe(req.body, 0);
  if (req.query)  Object.assign(req.query,  deepSanitize(req.query));
  if (req.params) Object.assign(req.params, deepSanitize(req.params));
  next();
};