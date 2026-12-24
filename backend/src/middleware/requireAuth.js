import { unauthorized } from "../utils/response.js";

export const requireAuth = (req, res, next) => {
  const session = req.session;

  if (!session?.userId) {
    return unauthorized(res, "Access denied. Please login.");
  }

  if (session.role && session.role !== "admin") {
    return unauthorized(res, "Admin access is required.");
  }

  // Enforce the 24 h absolute expiry set in createSession.
  // The session cookie itself lasts 7 days (rolling), so this is the only
  // thing preventing indefinite sessions after a single login.
  if (session.absoluteExpiry && Date.now() > session.absoluteExpiry) {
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