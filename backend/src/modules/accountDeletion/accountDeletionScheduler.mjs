
import mongoose from "mongoose";

import {
  expirePendingDeletionRequests,
} from "./accountDeletionService.mjs";

import {
  processNextAccountDeletionRequest,
} from "./accountDeletionCleanupWorker.mjs";

const EXPIRY_INTERVAL_MS = 60 * 1000;
const CLEANUP_INTERVAL_MS = 60 * 1000;

let expiryInterval = null;
let cleanupInterval = null;

let expiryTask = null;
let cleanupTask = null;

function isDatabaseConnected() {
  return mongoose.connection.readyState === 1;
}

async function runExpirySafely() {
  if (expiryTask) {
    return expiryTask;
  }

  if (!isDatabaseConnected()) {
    return;
  }

  expiryTask = (async () => {
    try {
      const summary =
        await expirePendingDeletionRequests();

      if (summary.expiredCount > 0) {
        console.log(
          "Account deletion expiry:",
          summary
        );
      }
    } catch (error) {
      console.error(
        "Account deletion expiry failed:",
        error.message
      );
    }
  })();

  try {
    await expiryTask;
  } finally {
    expiryTask = null;
  }
}

async function runCleanupSafely() {
  if (cleanupTask) {
    return cleanupTask;
  }

  if (!isDatabaseConnected()) {
    return;
  }

  cleanupTask = (async () => {
    try {
      const summary =
        await processNextAccountDeletionRequest();

      if (summary.processed) {
        console.log(
          "Account deletion cleanup:",
          summary
        );
      }
    } catch (error) {
      console.error(
        "Account deletion cleanup failed:",
        error.message
      );
    }
  })();

  try {
    await cleanupTask;
  } finally {
    cleanupTask = null;
  }
}

export function startAccountDeletionScheduler() {
  if (expiryInterval || cleanupInterval) {
    return;
  }

  void runExpirySafely();

  expiryInterval = setInterval(() => {
    void runExpirySafely();
  }, EXPIRY_INTERVAL_MS);

  cleanupInterval = setInterval(() => {
    void runCleanupSafely();
  }, CLEANUP_INTERVAL_MS);

  expiryInterval.unref();
  cleanupInterval.unref();
}

export async function stopAccountDeletionScheduler() {
  if (expiryInterval) {
    clearInterval(expiryInterval);
    expiryInterval = null;
  }

  if (cleanupInterval) {
    clearInterval(cleanupInterval);
    cleanupInterval = null;
  }

  await Promise.all(
    [expiryTask, cleanupTask].filter(Boolean)
  );
}
