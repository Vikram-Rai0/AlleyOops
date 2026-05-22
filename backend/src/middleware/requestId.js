import { randomUUID } from "crypto";

// Attach a unique request ID to every request.
// Honours a forwarded ID from a trusted reverse proxy (nginx / Railway),
// otherwise generates a fresh UUID.
export const requestId = (req, res, next) => {
  req.id = req.headers["x-request-id"] || randomUUID();
  res.setHeader("X-Request-Id", req.id);
  next();
};