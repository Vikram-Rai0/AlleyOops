export const ok = (res, data = null, message = "Success", status = 200) =>
  res.status(status).json({ success: true, message, data, error: null });

export const created = (res, data = null, message = "Created") =>
  res.status(201).json({ success: true, message, data, error: null });

export const paginated = (res, data, pagination, message = "Success", extra = null) =>
  res.status(200).json({
    success: true,
    message,
    data,
    pagination,
    ...(extra && typeof extra === "object" ? extra : {}),
    error: null,
  });

export const badRequest = (res, message = "Bad request") =>
  res.status(400).json({ success: false, message, data: null, error: "BAD_REQUEST" });

export const unauthorized = (res, message = "Unauthorized") =>
  res.status(401).json({ success: false, message, data: null, error: "UNAUTHORIZED" });

export const forbidden = (res, message = "Forbidden") =>
  res.status(403).json({ success: false, message, data: null, error: "FORBIDDEN" });

export const notFound = (res, message = "Not found") =>
  res.status(404).json({ success: false, message, data: null, error: "NOT_FOUND" });

export const conflict = (res, message = "Conflict") =>
  res.status(409).json({ success: false, message, data: null, error: "CONFLICT" });

export const tooManyRequests = (res, message = "Too many requests. Please try again later.") =>
  res.status(429).json({ success: false, message, data: null, error: "TOO_MANY_REQUESTS" });

export const serverError = (res, message = "Server error") =>
  res.status(500).json({ success: false, message, data: null, error: "SERVER_ERROR" });