// src/middleware/requireAuth.js
import { unauthorized, serverError } from "../utils/response.js";

export const requireAuth = (req, res, next) => {
  const session = req.session;

  if (!session?.userId) {
    return unauthorized(res, "Access denied. Please login.");
  }

  // Enforce absolute session expiry (set in createSession)
  if (session.absoluteExpiry && Date.now() > session.absoluteExpiry) {
    req.session.destroy(() => {});
    return unauthorized(res, "Session expired. Please login again.");
  }

  req.user = {
    id:   session.userId,
    role: session.role || "admin",
  };

  return next();
};