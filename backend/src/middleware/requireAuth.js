import { unauthorized } from "../utils/response.js";

export const requireAuth = (req, res, next) => {
  const session = req.session;

  if (!session?.userId) {
    return unauthorized(res, "Access denied. Please login.");
  }

  if (session.role && session.role !== "admin") {
    return unauthorized(res, "Admin access is required.");
  }

  if (
    session.absoluteExpiry &&
    Date.now() > session.absoluteExpiry
  ) {
    req.session.destroy(() => {});
    res.clearCookie("session_id", {
      httpOnly: true,
      secure:   process.env.NODE_ENV === "production",
      sameSite: "lax",
    });
    res.clearCookie("csrf_token", {
      secure:   process.env.NODE_ENV === "production",
      sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
      path: "/",
      domain: process.env.COOKIE_DOMAIN || undefined,
    });
    return unauthorized(res, "Session expired. Please login again.");
  }

  req.user = {
    id:       session.userId,
    username: session.username,
    role:     session.role || "admin",
  };

  return next();
};