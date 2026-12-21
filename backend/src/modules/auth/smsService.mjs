
function maskMobile(mobile) {
  if (typeof mobile !== "string" || mobile.length < 4) {
    return "[hidden]";
  }

  return `******${mobile.slice(-4)}`;
}

export async function sendOtpSms(mobile, otp) {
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

  if (!isDevelopmentConsoleMode && !isIsolatedTestConsoleMode) {
    throw new Error("SMS_PROVIDER_NOT_CONFIGURED");
  }

  if (
    typeof otp !== "string" ||
    !/^\d{6}$/.test(otp)
  ) {
    throw new Error("INVALID_OTP");
  }

  console.log("\n========== TEST OTP ==========");
  console.log("Destination:", maskMobile(mobile));
  console.log("OTP:", otp);
  console.log("Expires in: 5 minutes");
  console.log("Console delivery only.");
  console.log("==============================\n");

  return { success: true };
}
