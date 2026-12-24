import test from "node:test";
import assert from "node:assert/strict";
import {
  amountsMatch,
  signEsewaFields,
  verifyEsewaSignature,
} from "../src/services/esewaService.js";

test("generates the eSewa ePay V2 HMAC using signed field order", () => {
  const fields = {
    total_amount: "100",
    transaction_uuid: "11-201-13",
    product_code: "EPAYTEST",
    signed_field_names: "total_amount,transaction_uuid,product_code",
  };

  assert.equal(
    signEsewaFields(fields, "8gBm/:&EnhH.1/q"),
    "5DZywcrTKD0gia/rsSMcrRHmJl+4Tbol6S+lWgdJ94E=",
  );
});

test("verifies signed callback fields and rejects tampered amounts", () => {
  const fields = {
    status: "COMPLETE",
    total_amount: "100",
    transaction_uuid: "11-201-13",
    product_code: "EPAYTEST",
    signed_field_names: "status,total_amount,transaction_uuid,product_code",
  };
  const response = {
    ...fields,
    signature: signEsewaFields(fields, "test-secret"),
  };

  assert.equal(verifyEsewaSignature(response, "test-secret"), true);
  assert.equal(
    verifyEsewaSignature({ ...response, total_amount: "101" }, "test-secret"),
    false,
  );
});

test("compares decimal amounts without being affected by display commas", () => {
  assert.equal(amountsMatch("1,000.00", 1000), true);
  assert.equal(amountsMatch("1000.01", "1000.00"), false);
  assert.equal(amountsMatch("NaN", 0), false);
});
