import "./config/env.mjs";
import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import mongoose from "mongoose";
import { RedisStore } from "rate-limit-redis";

import authRoutes from "./modules/auth/authRoutes.mjs";
import superAdminRoutes from "./modules/superAdmin/superAdminRoutes.mjs";
import studentRoutes from "./modules/students/studentRoutes.mjs";
import reportRoutes from "./modules/reports/reportRoutes.mjs";
import managerAdminRoutes from "./modules/managerAdmin/managerAdminRoutes.mjs";
import telecallerRoutes from "./modules/telecaller/telecallerRoutes.mjs";
import consultationRoutes from "./modules/consultation/consultationRoutes.mjs";

import collegeRoutes from "./modules/colleges/collegeRoutes.mjs";
import courseRoutes from "./modules/courses/courseRoutes.mjs";
import leadRoutes from "./modules/leads/leadRoutes.mjs";
import { listAdminsController } from "./modules/superAdmin/listAdminsController.mjs";
import { requireAuth } from "./modules/auth/authMiddleware.mjs";
import { allowRoles } from "./modules/auth/roleMiddleware.mjs";
import applicationRoutes from "./modules/applications/applicationRoutes.mjs";
import accountDeletionRoutes from "./modules/accountDeletion/accountDeletionRoutes.mjs";

import AccountDeletionLock from "./modules/accountDeletion/accountDeletionLockModel.mjs";

import {
  startAccountDeletionScheduler,
  stopAccountDeletionScheduler,
} from "./modules/accountDeletion/accountDeletionScheduler.mjs";

import {
  startTelecallerSchedulers,
  stopTelecallerSchedulers,
} from "./modules/telecaller/telecallerScheduler.mjs";

import { requireTrustedOrigin } from "./middleware/requireTrustedOrigin.mjs";
import connectDB from "./config/db.js";

import {
  connectValkey,
  getValkeyClient,
  closeValkey,
} from "./config/valkey.mjs";



const app = express();

app.set("trust proxy", 1);
app.disable("x-powered-by");

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" },
  })
);

// CORS: allow only configured frontend origins.
const allowedOrigins = (
  process.env.FRONTEND_URLS || "http://localhost:5173"
)
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }

      return callback(new Error("CORS origin not allowed"));
    },
    credentials: true,
  })
);

// Protect state-changing API requests against CSRF.
app.use("/api", requireTrustedOrigin);

// Limit request body sizes.
app.use(express.json({ limit: "20kb" }));

app.use(
  express.urlencoded({
    extended: true,
    limit: "20kb",
  })
);

app.use(cookieParser());

// Shared Valkey store in production.
// Local development retains the default in-memory store.
const generalRateLimitStore =
  process.env.NODE_ENV === "production"
    ? new RedisStore({
      prefix: "admizan:ratelimit:",
      sendCommandCluster: ({ key, isReadOnly, command }) =>
        getValkeyClient().sendCommand(
          key,
          isReadOnly,
          command
        ),
    })
    : undefined;

// General API rate limit.
app.use(
  "/api",
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 500,
    skip: (req) =>
      req.path.startsWith("/auth") || req.path === "/health",
    standardHeaders: true,
    legacyHeaders: false,
    store: generalRateLimitStore,
    passOnStoreError: false,
    message: {
      success: false,
      message: "Too many requests. Please try again later.",
    },
  })
);

// Basic API response.
app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Admission Panel API is running",
  });
});

// Health check.
app.get("/api/health", (req, res) => {
  const databaseConnected = mongoose.connection.readyState === 1;

  let valkeyConnected = true;

  if (process.env.NODE_ENV === "production") {
    try {
      valkeyConnected = getValkeyClient().isReady;
    } catch {
      valkeyConnected = false;
    }
  }

  const servicesConnected = databaseConnected && valkeyConnected;

  return res.status(servicesConnected ? 200 : 503).json({
    success: servicesConnected,
    message: "Admission Panel API health check",
    database: databaseConnected ? "connected" : "disconnected",
    valkey: valkeyConnected ? "connected" : "disconnected",
  });
});

app.use("/api/auth", authRoutes);
app.use("/api/superadmin", superAdminRoutes);
app.use("/api/superAdmin/leads", leadRoutes);
app.use("/api/leads", leadRoutes);

app.get(
  "/api/superAdmin/listAdmins",
  requireAuth,
  allowRoles("superAdmin"),
  listAdminsController
);

app.use("/api/managerAdmin", managerAdminRoutes);
app.use("/api/students", studentRoutes);
app.use("/api/reports", reportRoutes);
app.use("/api/telecaller", telecallerRoutes);
app.use("/api/consultation", consultationRoutes);

app.use("/api/colleges", collegeRoutes);
app.use("/api/courses", courseRoutes);
app.use("/api/applications", applicationRoutes);

app.use("/api/accountDeletion", accountDeletionRoutes);

// Handle unknown routes.
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "Route not found",
  });
});

// Centralized error handler.
app.use((err, req, res, next) => {
  if (res.headersSent) {
    return next(err);
  }

  if (err.message === "CORS origin not allowed") {
    return res.status(403).json({
      success: false,
      message: "Origin not allowed",
    });
  }

  if (err.type === "entity.too.large") {
    return res.status(413).json({
      success: false,
      message: "Request body is too large",
    });
  }

  if (err.type === "entity.parse.failed") {
    return res.status(400).json({
      success: false,
      message: "Invalid JSON request body",
    });
  }

  const statusCode =
    Number.isInteger(err.statusCode) &&
      err.statusCode >= 400 &&
      err.statusCode < 500
      ? err.statusCode
      : 500;

  if (statusCode >= 500) {
    console.error("Request error:", err);
  }

  return res.status(statusCode).json({
    success: false,
    message:
      statusCode >= 500
        ? "Internal server error"
        : err.message || "Request failed",
  });
});

const PORT = Number(process.env.PORT) || 8000;

async function startServer() {
  try {
    await connectDB();

    // Connect shared Valkey store in production.
    if (process.env.NODE_ENV === "production") {
      await connectValkey();
    }

    // Ensure the unique account-deletion lock index exists.
    await AccountDeletionLock.init();

    console.log("Account deletion lock indexes initialized.");

    const server = app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });

    // Start telecaller daily schedulers.
    startTelecallerSchedulers();

    // Start account deletion expiry and cleanup schedulers.
    startAccountDeletionScheduler();

    let isShuttingDown = false;

    // Graceful shutdown.
    const shutdown = async (signal) => {
      if (isShuttingDown) {
        return;
      }

      isShuttingDown = true;

      console.log(`${signal} received. Shutting down...`);

      try {
        // Stop telecaller scheduled jobs.
        stopTelecallerSchedulers();

        // Stop account deletion timers and wait
        // for already-running expiry or cleanup work.
        const accountDeletionStopped =
          stopAccountDeletionScheduler();

        // Stop accepting new HTTP connections.
        const serverClosed = new Promise((resolve, reject) => {
          server.close((error) => {
            if (error) {
              reject(error);
              return;
            }

            resolve();
          });
        });

        // Force-close remaining HTTP connections after 30 seconds.
        const httpShutdownTimer = setTimeout(() => {
          console.warn(
            "HTTP shutdown timeout reached. Closing remaining connections."
          );

          server.closeAllConnections();
        }, 30_000);

        // Wait for HTTP connections to close.
        try {
          await serverClosed;
        } finally {
          clearTimeout(httpShutdownTimer);
        }

        // Wait for Account Deletion scheduler work to finish.
        await accountDeletionStopped;

        // Close Valkey after application work has stopped.
        if (process.env.NODE_ENV === "production") {
          await closeValkey();
        }

        // Disconnect MongoDB.
        await mongoose.disconnect();

        console.log(
          "Database disconnected. Shutdown complete."
        );

        process.exit(0);
      } catch (error) {
        console.error(
          "Shutdown failed:",
          error.message
        );

        process.exit(1);
      }
    };

    process.once("SIGINT", () => {
      void shutdown("SIGINT");
    });

    process.once("SIGTERM", () => {
      void shutdown("SIGTERM");
    });
  } catch (error) {
    console.error(
      "Backend startup failed:",
      error.message
    );

    // Close Valkey if it was initialized.
    if (process.env.NODE_ENV === "production") {
      try {
        await closeValkey();
      } catch (cleanupError) {
        console.error(
          "Valkey startup cleanup failed:",
          cleanupError.message
        );
      }
    }

    // Disconnect MongoDB if it was initialized.
    try {
      await mongoose.disconnect();
    } catch (cleanupError) {
      console.error(
        "MongoDB startup cleanup failed:",
        cleanupError.message
      );
    }

    process.exitCode = 1;
  }
}

startServer();