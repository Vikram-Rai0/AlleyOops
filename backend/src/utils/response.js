// src/utils/response.js
// Centralised, consistent API response shape:
// { success, message, data, pagination?, error }

export const ok = (res, data = null, message = "Success", status = 200) =>
  res.status(status).json({ success: true, message, data, error: null });

export const created = (res, data = null, message = "Created successfully") =>
  res.status(201).json({ success: true, message, data, error: null });

export const paginated = (res, data, pagination, message = "Success") =>
  res.status(200).json({ success: true, message, data, pagination, error: null });

export const badRequest = (res, message = "Bad request", error = null) =>
  res.status(400).json({ success: false, message, data: null, error });

export const unauthorized = (res, message = "Unauthorized") =>
  res.status(401).json({ success: false, message, data: null, error: null });

export const forbidden = (res, message = "Forbidden") =>
  res.status(403).json({ success: false, message, data: null, error: null });

export const notFound = (res, message = "Not found") =>
  res.status(404).json({ success: false, message, data: null, error: null });

export const conflict = (res, message = "Conflict") =>
  res.status(409).json({ success: false, message, data: null, error: null });

export const serverError = (res, message = "Internal server error") =>
  res.status(500).json({ success: false, message, data: null, error: null });
