import dotenv from "dotenv";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { createServer } from "node:http";

const envPath = fileURLToPath(new URL("../.env.test", import.meta.url));

// Load local .env.test when available.
// Existing environment variables (including SSM values) take priority.
if (existsSync(envPath)) {
  const envResult = dotenv.config({
    path: envPath,
    override: false,
  });

  if (envResult.error) {
    throw new Error("Could not load .env.test. Test server startup stopped.");
  }
}

const expectedDatabase = "admission-panel-deletion-test";
const expectedBucket = "admizan-student-deletion-test-2026";
const expectedRegion = "ap-southeast-2";

if (process.env.NODE_ENV !== "test") {
  throw new Error("Test server requires NODE_ENV=test.");
}

if (!process.env.MONGODB_URI) {
  throw new Error("Test MONGODB_URI is missing.");
}

let databaseUrl;

try {
  databaseUrl = new URL(process.env.MONGODB_URI);
} catch {
  throw new Error("Test MONGODB_URI is invalid.");
}

const actualDatabase = decodeURIComponent(
  databaseUrl.pathname.replace(/^\/+/, "")
);

if (actualDatabase !== expectedDatabase) {
  throw new Error("Wrong MongoDB database. Test server startup stopped.");
}

if (process.env.AWS_S3_BUCKET_NAME !== expectedBucket) {
  throw new Error("Wrong S3 bucket. Test server startup stopped.");
}

if (process.env.AWS_REGION !== expectedRegion) {
  throw new Error("Wrong AWS region. Test server startup stopped.");
}

if (
  process.env.STORAGE_PROVIDER !== "aws" ||
  process.env.STUDENT_DOCUMENT_STORAGE_PROVIDER !== "aws"
) {
  throw new Error("Test server requires AWS storage providers.");
}

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
  throw new Error("Test JWT_SECRET is missing or too short.");
}

if (
  !process.env.OTP_HMAC_SECRET ||
  Buffer.byteLength(process.env.OTP_HMAC_SECRET, "utf8") < 32
) {
  throw new Error("Test OTP_HMAC_SECRET is missing or too short.");
}

if (!["console", "fast2sms"].includes(process.env.OTP_DELIVERY_MODE)) {
  throw new Error("Test OTP_DELIVERY_MODE is invalid.");
}

if (Number(process.env.PORT) !== 8001) {
  throw new Error("Test server must use port 8001.");
}

// Import application modules only after environment variables are loaded.
const express = (await import("express")).default;
const helmet = (await import("helmet")).default;
const cookieParser = (await import("cookie-parser")).default;
const mongoose = (await import("mongoose")).default;
const rateLimit = (await import("express-rate-limit")).default;

const connectDB = (await import("./config/db.js")).default;

const { loginController } = await import(
  "./modules/auth/loginController.mjs"
);

const { requireAuth } = await import(
  "./modules/auth/authMiddleware.mjs"
);

const { requireTrustedOrigin } = await import(
  "./middleware/requireTrustedOrigin.mjs"
);

const accountDeletionRoutes = (
  await import("./modules/accountDeletion/accountDeletionRoutes.mjs")
).default;

const AccountDeletionLock = (
  await import("./modules/accountDeletion/accountDeletionLockModel.mjs")
).default;

const app = express();

app.disable("x-powered-by");
app.use(helmet());
app.use(express.json({ limit: "20kb" }));
app.use(express.urlencoded({ extended: true, limit: "20kb" }));
app.use(cookieParser());

// Apply the existing trusted-origin protection to API requests.
app.use("/api", requireTrustedOrigin);

app.get("/api/health", (_req, res) => {
  res.status(200).json({
    success: true,
    message: "Isolated test server is running.",
  });
});

// Keep the production login rate limit for Postman testing.
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: true,
});

const authRouter = express.Router();

authRouter.post("/login", loginLimiter, loginController);

authRouter.get("/me", requireAuth, (req, res) => {
  res.status(200).json({
    success: true,
    user: req.user,
  });
});

app.use("/api/auth", authRouter);

// Mount the actual router.
// Its original rate limits and requireAuth middleware remain active.
app.use("/api/accountDeletion", accountDeletionRoutes);

app.use((_req, res) => {
  res.status(404).json({
    success: false,
    message: "Test endpoint not found.",
  });
});

app.use((error, _req, res, _next) => {
  console.error("Test server error:", error.message);

  res.status(500).json({
    success: false,
    message: "Test server encountered an error.",
  });
});

let httpServer;

try {
  await connectDB();
  await AccountDeletionLock.init();

  httpServer = createServer(app);

  await new Promise((resolve, reject) => {
    httpServer.once("error", reject);
    httpServer.listen(8001, "127.0.0.1", resolve);
  });

  console.log("Isolated test server running on http://127.0.0.1:8001");
  console.log("Database:", expectedDatabase);
  console.log("S3 bucket:", expectedBucket);
  console.log("Background schedulers: disabled");
  console.log("OTP and deletion confirmation: enabled for isolated testing");
} catch (error) {
  console.error("Test server startup failed:", error.message);

  if (httpServer?.listening) {
    httpServer.close();
  }

  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }

  process.exitCode = 1;
}