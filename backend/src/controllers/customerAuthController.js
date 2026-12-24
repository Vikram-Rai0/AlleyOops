import {
  createCustomerSession,
  getCustomerById,
  requestCustomerOtp,
  verifyCustomerOtp,
} from "../services/customerAuthService.js";
import { destroySession } from "../services/authService.js";
import { withCsrf } from "../middleware/csrf.js";
import * as R from "../utils/response.js";

export const requestOtp = async (req, res, next) => {
  try {
    await requestCustomerOtp(req.body.phone);
    return R.ok(
      res,
      null,
      "Verification code sent. It expires in 5 minutes.",
    );
  } catch (error) {
    next(error);
  }
};

export const verifyOtp = async (req, res, next) => {
  try {
    const customer = await verifyCustomerOtp(req.body.phone, req.body.code);
    await createCustomerSession(req, res, customer);
    return R.ok(
      res,
      withCsrf(req, {
        id: customer.id,
        phone: customer.phone,
        role: "customer",
      }),
      "Phone verified.",
    );
  } catch (error) {
    next(error);
  }
};

export const me = async (req, res, next) => {
  try {
    if (
      req.session?.role !== "customer" ||
      !req.session.customerId ||
      (req.session.absoluteExpiry &&
        Date.now() > req.session.absoluteExpiry)
    ) {
      return R.ok(res, null, "No customer session.");
    }
    const customer = await getCustomerById(req.session.customerId);
    if (!customer) return R.ok(res, null, "No customer session.");
    return R.ok(res, { ...customer, role: "customer" });
  } catch (error) {
    next(error);
  }
};

export const logout = async (req, res, next) => {
  try {
    await destroySession(req, res);
    return R.ok(res, null, "Signed out.");
  } catch (error) {
    next(error);
  }
};
