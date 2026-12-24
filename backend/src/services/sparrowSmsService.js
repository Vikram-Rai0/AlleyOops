const appError = (message, statusCode = 503) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  error.isOperational = true;
  return error;
};

export const sendVerificationSms = async (phone, code) => {
  if (process.env.SPARROW_SMS_ENABLED !== "true") {
    throw appError("Phone verification is temporarily unavailable.", 503);
  }

  const token = process.env.SPARROW_SMS_TOKEN;
  const sender = process.env.SPARROW_SMS_SENDER;
  if (!token || !sender) {
    throw appError("Phone verification is temporarily unavailable.", 503);
  }

  const body = new URLSearchParams({
    token,
    from: sender,
    to: phone,
    text: `Your AlleyOops verification code is ${code}. It expires in 5 minutes. Do not share it.`,
  });

  let response;
  try {
    response = await fetch("https://api.sparrowsms.com/v2/sms/", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body,
      signal: AbortSignal.timeout(8_000),
    });
  } catch {
    throw appError("Could not send a verification code. Please try again.");
  }

  let result;
  try {
    result = await response.json();
  } catch {
    throw appError("The SMS provider returned an invalid response.");
  }

  if (
    !response.ok ||
    Number(result?.response_code) !== 200 ||
    Number(result?.count) < 1
  ) {
    throw appError("Could not send a verification code. Please try again.");
  }
};
