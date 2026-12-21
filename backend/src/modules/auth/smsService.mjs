
function maskMobile(mobile) {
  if (typeof mobile !== "string" || mobile.length < 4) {
    return "[hidden]";
  }

  return `******${mobile.slice(-4)}`;
}

const FAST2SMS_API_URL =
  "https://www.fast2sms.com/dev/bulkV2";

const SMS_REQUEST_TIMEOUT_MS = 10000;

function getFast2SmsConfig() {
  const apiKey = process.env.FAST2SMS_API_KEY?.trim();
  const senderId = process.env.FAST2SMS_SENDER_ID?.trim();
  const messageId = process.env.FAST2SMS_MESSAGE_ID?.trim();

  if (!apiKey || !senderId || !messageId) {
    throw new Error("SMS_PROVIDER_NOT_CONFIGURED");
  }

  if (!/^\d+$/.test(messageId)) {
    throw new Error("INVALID_FAST2SMS_MESSAGE_ID");
  }

  return {
    apiKey,
    senderId,
    messageId,
  };
}

function getIndianMobileNumber(mobile) {
  if (
    typeof mobile !== "string" ||
    !/^\+91[6-9]\d{9}$/.test(mobile)
  ) {
    throw new Error("INVALID_MOBILE");
  }

  return mobile.slice(3);
}


async function sendThroughFast2Sms(mobile, otp) {
  const { apiKey, senderId, messageId } =
    getFast2SmsConfig();

  const indianMobile = getIndianMobileNumber(mobile);

  const payload = {
    route: "dlt",
    sender_id: senderId,
    message: Number(messageId),
    variables_values: otp,
    numbers: indianMobile,
  };

  let response;
  console.log("[Fast2SMS] Outgoing DLT request:", {
  endpoint: FAST2SMS_API_URL,
  method: "POST",
  senderId: payload.sender_id,
  messageId: payload.message,
  route: payload.route,
  mobileLastFour: String(payload.numbers).slice(-4),
  mobileLength: String(payload.numbers).length,
  otpVariablePresent: Boolean(payload.variables_values),
});

  try {
    response = await fetch(FAST2SMS_API_URL, {
      method: "POST",
      headers: {
        authorization: apiKey,
        accept: "application/json",
        "content-type": "application/json",
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(SMS_REQUEST_TIMEOUT_MS),
    });
  } catch (error) {
    if (
      error?.name === "TimeoutError" ||
      error?.name === "AbortError"
    ) {
      throw new Error("SMS_PROVIDER_TIMEOUT");
    }

    throw new Error("SMS_PROVIDER_UNAVAILABLE");
  }

  if (!response.ok) {
    const errorBody = await response.text();

    console.error("[Fast2SMS] HTTP rejection:", {
      status: response.status,
      responseBody: errorBody,
    });

    throw new Error("SMS_PROVIDER_REJECTED");
  }
  let providerResult;

  try {
    providerResult = await response.json();
  } catch {
    throw new Error("SMS_PROVIDER_INVALID_RESPONSE");
  }

  if (
    providerResult?.return !== true ||
    typeof providerResult?.request_id !== "string" ||
    !providerResult.request_id.trim()
  ) {
    console.error("[Fast2SMS] Provider rejection:", {
      return: providerResult?.return,
      message: providerResult?.message,
    });

    throw new Error("SMS_PROVIDER_REJECTED");
  }
console.log("[Fast2SMS] Delivery accepted:", {
  success: providerResult.return,
  requestId: providerResult.request_id,
});
  return {
    success: true,
    provider: "fast2sms",
    requestId: providerResult.request_id,
  };
}


export async function sendOtpSms(mobile, otp) {
  if (
    typeof otp !== "string" ||
    !/^\d{6}$/.test(otp)
  ) {
    throw new Error("INVALID_OTP");
  }

  const isDevelopmentConsoleMode =
    process.env.NODE_ENV === "development" &&
    process.env.OTP_DELIVERY_MODE === "console";

  let isIsolatedTestConsoleMode = false;

  if (
    process.env.NODE_ENV === "test" &&
    process.env.OTP_DELIVERY_MODE === "console" &&
    process.env.AWS_S3_BUCKET_NAME ===
    "admizan-student-deletion-test-2026" &&
    process.env.AWS_REGION === "ap-southeast-2" &&
    Number(process.env.PORT) === 8001
  ) {
    try {
      const databaseUrl = new URL(process.env.MONGODB_URI);

      const databaseName = decodeURIComponent(
        databaseUrl.pathname.replace(/^\/+/, "")
      );

      isIsolatedTestConsoleMode =
        databaseName === "admission-panel-deletion-test";
    } catch {
      isIsolatedTestConsoleMode = false;
    }
  }

  if (
    isDevelopmentConsoleMode ||
    isIsolatedTestConsoleMode
  ) {
    console.log("\n========== TEST OTP ==========");
    console.log("Destination:", maskMobile(mobile));
    console.log("OTP:", otp);
    console.log("Expires in: 5 minutes");
    console.log("Console delivery only.");
    console.log("==============================\n");

    return { success: true };
  }

  // Never send real SMS from automated test environments.
  if (process.env.NODE_ENV === "test") {
    throw new Error("SMS_PROVIDER_NOT_CONFIGURED");
  }

  // Real SMS delivery must be explicitly enabled.
  if (process.env.OTP_DELIVERY_MODE !== "fast2sms") {
    throw new Error("SMS_PROVIDER_NOT_CONFIGURED");
  }

  return sendThroughFast2Sms(mobile, otp);
}
