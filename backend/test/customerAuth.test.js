import test from "node:test";
import assert from "node:assert/strict";
import { requireAuth } from "../src/middleware/requireAuth.js";
import {
  requireCustomer,
  requireCustomerForBooking,
} from "../src/middleware/requireCustomer.js";
import { sendVerificationSms } from "../src/services/sparrowSmsService.js";

test("cash bookings bypass customer phone authentication", () => {
  let continued = false;
  requireCustomerForBooking(
    { body: { payment_method: "cash" }, session: {} },
    response(),
    () => {
      continued = true;
    },
  );

  assert.equal(continued, true);
});

test("eSewa bookings do not require customer phone authentication", () => {
  let continued = false;
  requireCustomerForBooking(
    { body: { payment_method: "esewa" }, session: {} },
    response(),
    () => {
      continued = true;
    },
  );

  assert.equal(continued, true);
});

test("Sparrow SMS is disabled unless explicitly enabled", async () => {
  const previousEnabled = process.env.SPARROW_SMS_ENABLED;
  const previousToken = process.env.SPARROW_SMS_TOKEN;
  const previousSender = process.env.SPARROW_SMS_SENDER;

  process.env.SPARROW_SMS_ENABLED = "false";
  process.env.SPARROW_SMS_TOKEN = "test-token";
  process.env.SPARROW_SMS_SENDER = "TestSender";

  try {
    await assert.rejects(
      sendVerificationSms("9812345678", "123456"),
      (error) =>
        error.statusCode === 503 &&
        error.message === "Phone verification is temporarily unavailable.",
    );
  } finally {
    if (previousEnabled === undefined) delete process.env.SPARROW_SMS_ENABLED;
    else process.env.SPARROW_SMS_ENABLED = previousEnabled;
    if (previousToken === undefined) delete process.env.SPARROW_SMS_TOKEN;
    else process.env.SPARROW_SMS_TOKEN = previousToken;
    if (previousSender === undefined) delete process.env.SPARROW_SMS_SENDER;
    else process.env.SPARROW_SMS_SENDER = previousSender;
  }
});

const response = () => ({
  statusCode: null,
  body: null,
  status(code) {
    this.statusCode = code;
    return this;
  },
  json(body) {
    this.body = body;
    return this;
  },
});

test("customer sessions cannot access admin routes", () => {
  const res = response();
  let continued = false;

  requireAuth(
    { session: { userId: 7, customerId: 7, role: "customer" } },
    res,
    () => {
      continued = true;
    },
  );

  assert.equal(continued, false);
  assert.equal(res.statusCode, 401);
});

test("admin sessions cannot access customer booking routes", () => {
  const res = response();
  let continued = false;

  requireCustomer(
    { session: { userId: 1, role: "admin" } },
    res,
    () => {
      continued = true;
    },
  );

  assert.equal(continued, false);
  assert.equal(res.statusCode, 401);
});

test("a customer session supplies only the verified customer identity", () => {
  const req = {
    session: {
      userId: 7,
      customerId: 7,
      phone: "9812345678",
      role: "customer",
      absoluteExpiry: Date.now() + 60_000,
    },
  };
  let continued = false;

  requireCustomer(req, response(), () => {
    continued = true;
  });

  assert.equal(continued, true);
  assert.deepEqual(req.user, {
    id: 7,
    phone: "9812345678",
    role: "customer",
  });
});
