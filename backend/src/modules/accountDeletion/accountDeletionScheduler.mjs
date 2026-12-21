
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

async function runExpirySafely() {
  if (expiryTask) {
    return expiryTask;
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
        error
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
        error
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

  // Run expiry immediately after startup.
  void runExpirySafely();

  // Repeat expiry every 60 seconds.
  expiryInterval = setInterval(() => {
    void runExpirySafely();
  }, EXPIRY_INTERVAL_MS);

  // Cleanup starts only after the first 60-second interval.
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

  // Wait for any already-running tasks before database shutdown.
  await Promise.all(
    [expiryTask, cleanupTask].filter(Boolean)
  );
}
