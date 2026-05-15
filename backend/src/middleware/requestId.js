import { randomUUID } from "crypto";

// FIX 6: Attach a unique request ID to every request.
// This lets you correlate logs across the error handler, service layer,
// and external calls without relying on timestamps alone.
export const requestId = (req, res, next) => {
  // Honour forwarded ID from a trusted reverse proxy (nginx / ALB),
  // otherwise generate a fresh UUID.
  req.id = req.headers["x-request-id"] || randomUUID();
  res.setHeader("X-Request-Id", req.id);
  next();
};