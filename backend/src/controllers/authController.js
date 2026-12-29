// src/controllers/authController.js
import {
  attemptLogin,
  createSession,
  destroySession,
  createAdmin,
  createFirstAdmin,
  getAdminById,
} from "../services/authService.js";
import { ok, created, unauthorized } from "../utils/response.js";
import { withCsrf } from "../middleware/csrf.js";

export const login = async (req, res, next) => {
  try {
    const { username, password } = req.body;
    const admin = await attemptLogin(username, password);
    await createSession(req, res, admin);
    return ok(
      res,
      withCsrf(req, { id: admin.id, username: admin.username, role: "admin" }),
      "Login successful.",
    );
  } catch (err) {
    next(err);
  }
};

export const logout = async (req, res, next) => {
  try {
    await destroySession(req, res);
    return ok(res, null, "Logged out successfully.");
  } catch (err) {
    next(err);
  }
};

export const me = async (req, res, next) => {
  try {
    // FIX: req.user is fully populated by requireAuth from session data.
    // No DB hit needed for a simple identity check — if the session is valid
    // the account exists. Use getAdminById only if you need live account status
    // (e.g. detecting mid-session deactivation).
    return ok(
      res,
      withCsrf(req, {
        id:       req.user.id,
        username: req.user.username,
        role:     req.user.role,
      }),
    );
  } catch (err) {
    next(err);
  }
};

export const register = async (req, res, next) => {
  try {
    const { username, password } = req.body;
    const admin = await createFirstAdmin(username, password);
    return created(res, { id: admin.id, username: admin.username }, "Admin account created.");
  } catch (err) {
    next(err);
  }
};