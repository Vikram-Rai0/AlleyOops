import crypto from "node:crypto";

const appError = (message, statusCode = 503) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  error.isOperational = true;
  return error;
};

const amountString = (value) => {
  const normalized = String(value).replaceAll(",", "");
  const match = normalized.match(/^(\d+)(?:\.(\d{1,2}))?$/);
  if (!match) return null;
  const whole = match[1].replace(/^0+(?=\d)/, "");
  return `${whole}.${(match[2] || "").padEnd(2, "0")}`;
};

export const amountsMatch = (left, right) =>
  amountString(left) !== null && amountString(left) === amountString(right);

export const signEsewaFields = (fields, secret) => {
  const message = fields.signed_field_names
    .split(",")
    .map((field) => `${field}=${fields[field]}`)
    .join(",");

  return crypto.createHmac("sha256", secret).update(message).digest("base64");
};

export const verifyEsewaSignature = (payload, secret) => {
  if (
    !payload ||
    typeof payload.signed_field_names !== "string" ||
    typeof payload.signature !== "string"
  ) {
    return false;
  }

  const fields = payload.signed_field_names.split(",");
  if (
    fields.length === 0 ||
    !["status", "total_amount", "transaction_uuid", "product_code"].every(
      (field) => fields.includes(field),
    ) ||
    fields.some(
      (field) =>
        !/^[a-z_]+$/.test(field) ||
        typeof payload[field] !== "string",
    )
  ) {
    return false;
  }

  const expected = Buffer.from(signEsewaFields(payload, secret));
  const received = Buffer.from(payload.signature);
  return (
    expected.length === received.length &&
    crypto.timingSafeEqual(expected, received)
  );
};

const getConfig = () => {
  const environment = process.env.ESEWA_ENV || "uat";
  if (!["uat", "production"].includes(environment)) {
    throw appError("ESEWA_ENV must be 'uat' or 'production'.", 500);
  }

  const required = [
    "ESEWA_PRODUCT_CODE",
    "ESEWA_SECRET_KEY",
    "API_PUBLIC_URL",
    "FRONTEND_URL",
  ];
  const missing = required.filter((name) => !process.env[name]);
  if (missing.length) {
    throw appError(`eSewa is not configured. Missing: ${missing.join(", ")}.`, 503);
  }

  let apiUrl;
  let frontendUrl;
  try {
    apiUrl = new URL(process.env.API_PUBLIC_URL);
    frontendUrl = new URL(process.env.FRONTEND_URL);
  } catch {
    throw appError("API_PUBLIC_URL and FRONTEND_URL must be valid URLs.", 500);
  }

  if (
    environment === "production" &&
    (apiUrl.protocol !== "https:" || frontendUrl.protocol !== "https:")
  ) {
    throw appError("Production eSewa callback URLs must use HTTPS.", 500);
  }

  return {
    environment,
    productCode: process.env.ESEWA_PRODUCT_CODE,
    secretKey: process.env.ESEWA_SECRET_KEY,
    apiUrl,
    frontendUrl,
    gatewayUrl:
      environment === "production"
        ? "https://epay.esewa.com.np/api/epay/main/v2/form"
        : "https://rc-epay.esewa.com.np/api/epay/main/v2/form",
    statusUrl:
      environment === "production"
        ? "https://epay.esewa.com.np/api/epay/transaction/status/"
        : "https://uat.esewa.com.np/api/epay/transaction/status/",
  };
};

export const assertEsewaConfigured = () => {
  getConfig();
};

export const createEsewaForm = ({ transactionUuid, amount }) => {
  const config = getConfig();
  const totalAmount = amountString(amount);
  if (!totalAmount || totalAmount === "0.00") {
    throw appError("Online payment requires a positive amount.", 409);
  }

  const callbackUrl = (outcome) => {
    const url = new URL("/api/payments/esewa/callback", config.apiUrl);
    url.searchParams.set("transaction_uuid", transactionUuid);
    url.searchParams.set("outcome", outcome);
    return url.toString();
  };

  const fields = {
    amount: totalAmount,
    tax_amount: "0.00",
    total_amount: totalAmount,
    transaction_uuid: transactionUuid,
    product_code: config.productCode,
    product_service_charge: "0.00",
    product_delivery_charge: "0.00",
    success_url: callbackUrl("success"),
    failure_url: callbackUrl("failure"),
    signed_field_names: "total_amount,transaction_uuid,product_code",
  };
  fields.signature = signEsewaFields(fields, config.secretKey);

  return { action: config.gatewayUrl, fields };
};

export const fetchEsewaTransactionStatus = async ({
  transactionUuid,
  amount,
}) => {
  const config = getConfig();
  const url = new URL(config.statusUrl);
  url.searchParams.set("product_code", config.productCode);
  url.searchParams.set("total_amount", amountString(amount));
  url.searchParams.set("transaction_uuid", transactionUuid);

  let response;
  try {
    response = await fetch(url, {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(10_000),
    });
  } catch (error) {
    throw appError(`Could not reach eSewa to verify payment: ${error.message}`);
  }

  let result;
  try {
    result = await response.json();
  } catch {
    throw appError("eSewa returned an invalid payment status response.");
  }

  if (!response.ok || !result || typeof result.status !== "string") {
    throw appError("eSewa could not verify the payment at this time.");
  }

  if (
    result.product_code !== config.productCode ||
    result.transaction_uuid !== transactionUuid ||
    !amountsMatch(result.total_amount, amount)
  ) {
    throw appError("eSewa payment verification details did not match.", 502);
  }

  return result;
};

export const getEsewaSecret = () => getConfig().secretKey;
