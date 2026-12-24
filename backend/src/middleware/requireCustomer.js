import { unauthorized } from "../utils/response.js";

export const requireCustomer = (req, res, next) => {
  const session = req.session;
  if (
    session?.role !== "customer" ||
    !session.customerId ||
    !session.userId
  ) {
    return unauthorized(res, "Please sign in with your phone to continue.");
  }

  if (session.absoluteExpiry && Date.now() > session.absoluteExpiry) {
    req.session.destroy(() => {});
    res.clearCookie("session_id", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
    });
    res.clearCookie("csrf_token", {
      secure: process.env.NODE_ENV === "production",
      sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
      path: "/",
      domain: process.env.COOKIE_DOMAIN || undefined,
    });
    return unauthorized(res, "Your session expired. Please sign in again.");
  }

  req.user = {
    id: session.customerId,
    phone: session.phone,
    role: "customer",
  };
  return next();
};

export const requireCustomerForBooking = (req, res, next) => {
  req.user = null;
  return next();
};
