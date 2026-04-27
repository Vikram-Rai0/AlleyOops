// src/controllers/authController.js
import * as authService from "../services/authService.js";
import * as R from "../utils/response.js";

// POST /api/admin/login
export const login = async (req, res, next) => {
  try {
    const { username, password } = req.body;
    const admin = await authService.attemptLogin(username, password);
    const token = authService.signToken(admin.id);

    res.cookie(authService.COOKIE_NAME, token, authService.cookieOptions());

    return R.ok(res, { id: admin.id, username: admin.username }, "Login successful");
  } catch (err) {
    next(err);
  }
};

// POST /api/admin/register
export const register = async (req, res, next) => {
  try {
    const { username, password } = req.body;
    const admin = await authService.createAdmin(username, password);
    return R.created(res, admin, "User registered successfully.");
  } catch (err) {
    next(err);
  }
};

// POST /api/admin/logout
export const logout = (req, res) => {
  res.clearCookie(authService.COOKIE_NAME, {
    httpOnly: true,
    secure:   process.env.NODE_ENV === "production",
    sameSite: process.env.NODE_ENV === "production" ? "strict" : "lax",
    path:     "/",
  });
  return R.ok(res, null, "Logged out successfully.");
};

// GET /api/admin/me
export const me = async (req, res, next) => {
  try {
    const admin = await authService.getAdminById(req.user.id);
    if (!admin) return R.notFound(res, "Admin not found.");
    return R.ok(res, admin);
  } catch (err) {
    next(err);
  }
};
