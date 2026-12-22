import express from "express";
import dotenv from "dotenv";
import cors from "cors";
import cookieParser from "cookie-parser";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import mongoose from "mongoose";

import authRoutes from "./modules/auth/authRoutes.mjs";
import superAdminRoutes from "./modules/superAdmin/superAdminRoutes.mjs";
import studentRoutes from "./modules/students/studentRoutes.mjs";
import reportRoutes from "./modules/reports/reportRoutes.mjs";
import managerAdminRoutes from "./modules/managerAdmin/managerAdminRoutes.mjs";
import telecallerRoutes from "./modules/telecaller/telecallerRoutes.mjs";

import collegeRoutes from "./modules/colleges/collegeRoutes.mjs";
import courseRoutes from "./modules/courses/courseRoutes.mjs";
import leadRoutes from "./modules/leads/leadRoutes.mjs";
import { listAdminsController } from "./modules/users/listAdminsController.mjs";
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
  runStudentDocumentRecovery,
} from "./modules/studentDocuments/studentDocumentRecoveryService.mjs";

dotenv.config();

const app = express();

app.set("trust proxy", 1);
app.disable("x-powered-by");
app.use(helmet());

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

// General API rate limit.
app.use(
  "/api",
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 500,
    skip: (req) => req.path.startsWith("/auth"),
    standardHeaders: true,
    legacyHeaders: false,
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

  return res.status(databaseConnected ? 200 : 503).json({
    success: databaseConnected,
    message: "Admission Panel API health check",
    database: databaseConnected ? "connected" : "disconnected",
  });
});

app.use("/api/auth", authRoutes);

app.use("/api/superadmin", superAdminRoutes);
app.use("/api/superAdmin/leads", leadRoutes);
app.get(
  "/api/superAdmin/listAdmins",
  requireAuth,
  allowRoles("superAdmin"),
  listAdminsController
);
app.use("/api/superAdmin", superAdminRoutes);
app.use("/api/managerAdmin", managerAdminRoutes);
app.use("/api/students", studentRoutes);
app.use("/api/reports", reportRoutes);
app.use("/api/telecaller", telecallerRoutes);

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

const recoveryIntervalMs = 60 * 1000;

async function startServer() {
  try {
    await connectDB();

    const server = app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });

    // Start telecaller daily schedulers.
    startTelecallerSchedulers();

    // Run student document recovery safely.
    const runRecoverySafely = async () => {
      try {
        const summary =
          await runStudentDocumentRecovery();

        if (!summary.skipped) {
          console.log(
            "Student document recovery:",
            summary
          );
        }
      } catch (error) {
        console.error(
          "Student document recovery failed:",
          error
        );
      }
    };

    // Run once after startup.
    void runRecoverySafely();

    // Repeat recovery every 60 seconds.
    const recoveryInterval = setInterval(() => {
      void runRecoverySafely();
    }, recoveryIntervalMs);

    recoveryInterval.unref();

    // Graceful shutdown.
    const shutdown = (signal) => {
      console.log(`${signal} received. Shutting down...`);

      clearInterval(recoveryInterval);
      stopTelecallerSchedulers();

      server.close(async () => {
        try {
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
      });
    };

    process.once("SIGINT", () => shutdown("SIGINT"));
    process.once("SIGTERM", () => shutdown("SIGTERM"));
  } catch (error) {
    console.error(
      "Backend startup failed:",
      error.message
    );

    process.exit(1);
  }
}

startServer();