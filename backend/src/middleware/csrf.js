import crypto from "crypto";

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

const COOKIE_OPTS = {
  httpOnly: false,          // frontend JS must read this to set the header
  secure:   process.env.NODE_ENV === "production",
  sameSite: "lax",          // strict breaks post-login redirects
  maxAge:   7 * 24 * 60 * 60 * 1000,
  path:     "/",
  domain:   process.env.COOKIE_DOMAIN || undefined,
};

export const attachCsrf = (req, res, next) => {
  if (!req.session.csrfToken) {
    req.session.csrfToken = crypto.randomBytes(32).toString("hex");
  }
  res.cookie("csrf_token", req.session.csrfToken, COOKIE_OPTS);
  next();
};

export const validateCsrf = (req, res, next) => {
  if (SAFE_METHODS.has(req.method)) return next();

  const fromHeader  = req.headers["x-csrf-token"];
  const fromSession = req.session?.csrfToken;

  if (!fromHeader || !fromSession) {
    return res.status(403).json({
      success: false,
      message: "CSRF token missing.",
      data:    null,
      error:   "CSRF_MISSING",
    });
  }

  const a     = Buffer.from(fromHeader);
  const b     = Buffer.from(fromSession);
  const match = a.length === b.length && crypto.timingSafeEqual(a, b);

  if (!match) {
    return res.status(403).json({
      success: false,
      message: "CSRF token invalid.",
      data:    null,
      error:   "CSRF_INVALID",
    });
  }

  next();
};

// Always generates a FRESH token — call after login or password change.
// createSession pre-populates req.session.csrfToken before calling this,
// so this overwrites the cookie with the new session's token.
export const rotateCsrf = (req, res) => {
  req.session.csrfToken = crypto.randomBytes(32).toString("hex");
  res.cookie("csrf_token", req.session.csrfToken, COOKIE_OPTS);
};