import crypto from "node:crypto";
import pool from "../config/database.js";
import { rotateCsrf } from "../middleware/csrf.js";
import { normalizeCustomerPhone } from "../utils/customerPhone.js";
import { sendVerificationSms } from "./sparrowSmsService.js";

const appError = (message, statusCode = 400) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  error.isOperational = true;
  return error;
};

const otpHash = (phone, code) =>
  crypto
    .createHmac("sha256", process.env.SESSION_SECRET_CURRENT)
    .update(`${phone}:${code}`)
    .digest("hex");

const matchesOtp = (phone, code, storedHash) => {
  if (!/^[a-f0-9]{64}$/.test(storedHash || "")) return false;
  const expected = Buffer.from(otpHash(phone, code), "hex");
  const actual = Buffer.from(storedHash, "hex");
  return expected.length === actual.length && crypto.timingSafeEqual(expected, actual);
};

export const requestCustomerOtp = async (rawPhone) => {
  const phone = normalizeCustomerPhone(rawPhone);
  if (!phone) throw appError("Enter a valid Nepali mobile number.", 400);

  const conn = await pool.getConnection();
  let transactionOpen = false;
  try {
    await conn.beginTransaction();
    transactionOpen = true;
    await conn.execute(
      "INSERT IGNORE INTO customer_otp_challenges (phone) VALUES (?)",
      [phone],
    );
    const [[challenge]] = await conn.execute(
      `SELECT phone, code_hash, attempts, requests_in_window,
              TIMESTAMPDIFF(SECOND, last_sent_at, NOW()) AS seconds_since_sent,
              TIMESTAMPDIFF(SECOND, request_window_started_at, NOW()) AS seconds_in_window
       FROM customer_otp_challenges
       WHERE phone = ?
       FOR UPDATE`,
      [phone],
    );

    if (challenge.seconds_since_sent !== null && challenge.seconds_since_sent < 60) {
      throw appError("Wait a moment before requesting another code.", 429);
    }

    const windowExpired =
      challenge.seconds_in_window === null || challenge.seconds_in_window >= 900;
    const requestCount = windowExpired ? 0 : Number(challenge.requests_in_window);
    if (requestCount >= 3) {
      throw appError("Too many codes requested. Try again in 15 minutes.", 429);
    }

    const code = String(crypto.randomInt(100_000, 1_000_000));
    await sendVerificationSms(phone, code);

    await conn.execute(
      `UPDATE customer_otp_challenges
       SET code_hash = ?,
           expires_at = DATE_ADD(NOW(), INTERVAL 5 MINUTE),
           attempts = 0,
           last_sent_at = NOW(),
           request_window_started_at = ${
             windowExpired ? "NOW()" : "request_window_started_at"
           },
           requests_in_window = ?
       WHERE phone = ?`,
      [otpHash(phone, code), requestCount + 1, phone],
    );
    await conn.commit();
    transactionOpen = false;
  } catch (error) {
    if (transactionOpen) await conn.rollback();
    throw error;
  } finally {
    conn.release();
  }
};

export const verifyCustomerOtp = async (rawPhone, code) => {
  const phone = normalizeCustomerPhone(rawPhone);
  if (!phone || !/^\d{6}$/.test(String(code ?? ""))) {
    throw appError("The phone number or verification code is invalid.", 401);
  }

  const conn = await pool.getConnection();
  let transactionOpen = false;
  try {
    await conn.beginTransaction();
    transactionOpen = true;
    const [[challenge]] = await conn.execute(
      `SELECT code_hash, attempts,
              expires_at IS NOT NULL AND expires_at > NOW() AS is_valid
       FROM customer_otp_challenges
       WHERE phone = ?
       FOR UPDATE`,
      [phone],
    );
    const valid =
      challenge &&
      Boolean(challenge.is_valid) &&
      Number(challenge.attempts) < 5 &&
      matchesOtp(phone, String(code), challenge.code_hash);

    if (!valid) {
      if (challenge && Number(challenge.attempts) < 5) {
        const nextAttempts = Number(challenge.attempts) + 1;
        await conn.execute(
          `UPDATE customer_otp_challenges
           SET attempts = ?,
               expires_at = IF(? >= 5, NOW(), expires_at)
           WHERE phone = ?`,
          [nextAttempts, nextAttempts, phone],
        );
      }
      await conn.commit();
      transactionOpen = false;
      throw appError("The phone number or verification code is invalid or expired.", 401);
    }

    await conn.execute(
      "UPDATE customer_otp_challenges SET expires_at = NOW() WHERE phone = ?",
      [phone],
    );
    await conn.execute(
      "INSERT INTO customers (phone) VALUES (?) ON DUPLICATE KEY UPDATE phone = VALUES(phone)",
      [phone],
    );
    const [[customer]] = await conn.execute(
      "SELECT id, phone FROM customers WHERE phone = ? LIMIT 1",
      [phone],
    );
    await conn.commit();
    transactionOpen = false;
    return customer;
  } catch (error) {
    if (transactionOpen) await conn.rollback();
    throw error;
  } finally {
    conn.release();
  }
};

export const getCustomerById = async (id) => {
  const [[customer]] = await pool.execute(
    "SELECT id, phone FROM customers WHERE id = ? LIMIT 1",
    [id],
  );
  return customer ?? null;
};

export const createCustomerSession = (req, res, customer) =>
  new Promise((resolve, reject) => {
    req.session.regenerate((error) => {
      if (error) return reject(error);
      req.session.userId = customer.id;
      req.session.customerId = customer.id;
      req.session.phone = customer.phone;
      req.session.role = "customer";
      req.session.absoluteExpiry = Date.now() + 24 * 60 * 60 * 1000;
      req.session.save((saveError) => {
        if (saveError) return reject(saveError);
        rotateCsrf(req, res);
        resolve();
      });
    });
  });

