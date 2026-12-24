import test from "node:test";
import assert from "node:assert/strict";
import { normalizeCustomerPhone } from "../src/utils/customerPhone.js";

test("normalizes valid Nepali customer phones to the stored local form", () => {
  assert.equal(normalizeCustomerPhone("9812345678"), "9812345678");
  assert.equal(normalizeCustomerPhone("+977 9812345678"), "9812345678");
  assert.equal(normalizeCustomerPhone("977-9812345678"), "9812345678");
});

test("rejects malformed or non-Nepali phone numbers", () => {
  assert.equal(normalizeCustomerPhone("981234567"), null);
  assert.equal(normalizeCustomerPhone("+1 4155550100"), null);
  assert.equal(normalizeCustomerPhone("phone"), null);
});
