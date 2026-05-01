import xss from "xss";

const deepSanitize = (obj) => {
  if (typeof obj === "string") return xss(obj);
  if (Array.isArray(obj)) return obj.map(deepSanitize);
  if (obj !== null && typeof obj === "object") {
    const out = {};
    for (const key of Object.keys(obj)) {
      out[key] = deepSanitize(obj[key]);
    }
    return out;
  }
  return obj;
};

export const sanitizeBody = (req, res, next) => {
  // req.body and req.params can be reassigned directly.
  // req.query is a getter-only property on IncomingMessage — reassigning it
  // throws "Cannot set property query ... which has only a getter".
  // Use Object.assign to mutate the existing object in place instead.
  if (req.body)   req.body   = deepSanitize(req.body);
  if (req.query)  Object.assign(req.query,  deepSanitize(req.query));
  if (req.params) Object.assign(req.params, deepSanitize(req.params));
  next();
};