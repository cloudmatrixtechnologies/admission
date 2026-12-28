
if (process.env.NODE_ENV !== "production") {
  await import("dotenv/config");
}
function requireEnv(name) {
  const value = process.env[name];

  if (!value || !value.trim()) {
    throw new Error(`${name} is missing from environment variables`);
  }

  return value;
}

function validateAllowedValue(name, allowedValues) {
  const value = process.env[name];

  if (value === undefined || value === "") {
    return;
  }

  if (!allowedValues.includes(value)) {
    throw new Error(`${name} has an invalid configuration`);
  }
}

function validateSecret(name, minimumLength = 32) {
  const value = requireEnv(name);

  if (value.length < minimumLength) {
    throw new Error(
      `${name} must be at least ${minimumLength} characters long`
    );
  }
}

function validateNumber(name, minimum, maximum) {
  const value = process.env[name];
if (value === undefined) {
  return;
}

if (!value.trim()) {
  throw new Error(`${name} has an invalid configuration`);
}

  const number = Number(value);

  if (
    !Number.isFinite(number) ||
    number < minimum ||
    number > maximum
  ) {
    throw new Error(`${name} has an invalid configuration`);
  }
}

function validateProductionEnvironment() {
  requireEnv("MONGODB_URI");

  validateSecret("JWT_SECRET");
  validateSecret("OTP_HMAC_SECRET");

  const frontendUrls = requireEnv("FRONTEND_URLS")
    .split(",")
    .map((url) => url.trim())
    .filter(Boolean);

  if (frontendUrls.length === 0) {
    throw new Error("FRONTEND_URLS must contain at least one URL");
  }

  for (const value of frontendUrls) {
    let url;

    try {
      url = new URL(value);
    } catch {
      throw new Error("FRONTEND_URLS contains an invalid URL");
    }

    if (url.protocol !== "https:" || url.origin !== value) {
      throw new Error(
        "Production FRONTEND_URLS must contain HTTPS origins without paths"
      );
    }
  }

  requireEnv("AWS_REGION");
  requireEnv("AWS_S3_BUCKET_NAME");

  if (requireEnv("STUDENT_DOCUMENT_STORAGE_PROVIDER") !== "aws") {
    throw new Error(
      "Production STUDENT_DOCUMENT_STORAGE_PROVIDER must be aws"
    );
  }

  if (requireEnv("OTP_DELIVERY_MODE") !== "fast2sms") {
    throw new Error(
      "Production OTP_DELIVERY_MODE must be fast2sms"
    );
  }

  requireEnv("FAST2SMS_API_KEY");
  requireEnv("FAST2SMS_SENDER_ID");
  requireEnv("FAST2SMS_MESSAGE_ID");

  requireEnv("VALKEY_HOST");
  requireEnv("VALKEY_CACHE_NAME");
  requireEnv("VALKEY_USER_ID");

  validateNumber("VALKEY_PORT", 1, 65535);
}

requireEnv("NODE_ENV");

validateAllowedValue("NODE_ENV", [
  "development",
  "test",
  "production",
]);

validateAllowedValue("OTP_DELIVERY_MODE", [
  "console",
  "fast2sms",
]);

validateAllowedValue("STUDENT_DOCUMENT_STORAGE_PROVIDER", [
  "aws",
]);

validateNumber("PORT", 1, 65535);
validateNumber("STUDENT_DOCUMENT_MAX_SIZE_MB", 1, 1024);

if (process.env.NODE_ENV === "production") {
  validateProductionEnvironment();
}
