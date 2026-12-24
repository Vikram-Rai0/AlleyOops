import * as bookingService from "../services/bookingService.js";
import {
  amountsMatch,
  getEsewaSecret,
  verifyEsewaSignature,
} from "../services/esewaService.js";
import { invalidateBookingCaches } from "../utils/cache.js";
import * as R from "../utils/response.js";
import {
  emitBookingUpdated,
  emitSlotsUpdated,
} from "../utils/socketEmitter.js";
import { writeAudit } from "../services/auditService.js";
import logger from "../utils/logger.js";

const decodeEsewaData = (encoded) => {
  const base64 = typeof encoded === "string" ? encoded.replace(/ /g, "+") : encoded;
  if (
    typeof base64 !== "string" ||
    base64.length > 8_192 ||
    !/^[A-Za-z0-9+/]+={0,2}$/.test(base64) ||
    base64.length % 4 === 1
  ) {
    throw new Error("Invalid eSewa response data.");
  }

  const buffer = Buffer.from(base64, "base64");
  if (
    buffer.toString("base64").replace(/=+$/, "") !==
    base64.replace(/=+$/, "")
  ) {
    throw new Error("Invalid eSewa response encoding.");
  }

  let payload;
  try {
    payload = JSON.parse(buffer.toString("utf8"));
  } catch {
    throw new Error("Invalid eSewa response payload.");
  }

  if (!verifyEsewaSignature(payload, getEsewaSecret())) {
    throw new Error("eSewa response signature is invalid.");
  }
  return payload;
};

const resultUrl = (status, transactionUuid) => {
  const url = new URL("/payment/result", process.env.FRONTEND_URL);
  url.searchParams.set("status", status);
  if (transactionUuid) {
    url.searchParams.set("transaction_uuid", transactionUuid);
  }
  return url.toString();
};

const publishPaymentResult = async (before, result, callbackData) => {
  if (!result.changed) return;

  await invalidateBookingCaches();
  if (result.slotIds?.length) {
    const slots = await bookingService.getSlotsByIds(result.slotIds);
    emitSlotsUpdated(slots);
  }
  emitBookingUpdated(
    result.id,
    result.displayId,
    result.status,
    result.paymentStatus,
  );
  await writeAudit({
    tableName: "bookings",
    recordId: result.id,
    action: "UPDATE",
    changedBy: null,
    oldData: {
      status: before?.booking_status,
      payment_status: before?.payment_status,
    },
    newData: {
      status: result.status,
      payment_status: result.paymentStatus,
      transaction_code: result.transactionCode,
      reference_id: result.referenceId,
      gateway_status: result.gatewayStatus ?? callbackData?.status,
    },
  });
};

export const verifyEsewaPayment = async (req, res, next) => {
  try {
    const before = await bookingService.getEsewaPayment(
      req.body.transaction_uuid,
    );
    const result = await bookingService.verifyEsewaPayment(
      req.body.transaction_uuid,
      undefined,
    );
    await publishPaymentResult(before, result);
    return R.ok(res, result, "Payment status checked.");
  } catch (error) {
    next(error);
  }
};

export const esewaCallback = async (req, res) => {
  const transactionUuid =
    typeof req.query.transaction_uuid === "string"
      ? req.query.transaction_uuid
      : null;
  let callbackData = null;

  try {
    if (req.query.data !== undefined) {
      callbackData = decodeEsewaData(req.query.data);
      if (callbackData.transaction_uuid !== transactionUuid) {
        throw new Error("eSewa response transaction does not match.");
      }
    }

    if (!transactionUuid) {
      return res.redirect(302, resultUrl("verification_error"));
    }

    const before = await bookingService.getEsewaPayment(transactionUuid);
    if (
      callbackData &&
      (!before ||
        callbackData.product_code !== process.env.ESEWA_PRODUCT_CODE ||
        !amountsMatch(callbackData.total_amount, before.amount))
    ) {
      throw new Error("eSewa response details do not match the booking.");
    }
    const result = await bookingService.verifyEsewaPayment(
      transactionUuid,
      callbackData,
    );
    await publishPaymentResult(before, result, callbackData);

    return res.redirect(
      302,
      resultUrl(result.paymentStatus, transactionUuid),
    );
  } catch (error) {
    logger.warn({
      message: "eSewa callback could not verify transaction",
      transactionUuid,
      error: error.message,
    });
    return res.redirect(
      302,
      resultUrl("processing", transactionUuid),
    );
  }
};
