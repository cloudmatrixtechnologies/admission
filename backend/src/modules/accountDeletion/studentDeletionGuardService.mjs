
import { randomUUID } from "node:crypto";
import mongoose from "mongoose";

import StudentDeletionGuard from "./studentDeletionGuardModel.mjs";

const DEFAULT_LEASE_DURATION_MS = 2 * 60 * 1000;
const DEFAULT_CLEANUP_LEASE_DURATION_MS = 2 * 60 * 1000;

const ALLOWED_OPERATION_TYPES = [
  "photoUpload",
  "documentUpload",
  "documentRecovery",
];

function createGuardError(code, message) {
  const error = new Error(message);
  error.code = code;
  return error;
}

function validateObjectId(value, fieldName) {
  if (!mongoose.isObjectIdOrHexString(value)) {
    throw createGuardError(
      "INVALID_GUARD_ID",
      `Invalid ${fieldName}.`
    );
  }
}

function validateLeaseDuration(leaseDurationMs, fieldName) {
  if (
    !Number.isFinite(leaseDurationMs) ||
    leaseDurationMs < 1000
  ) {
    throw createGuardError(
      "INVALID_LEASE_DURATION",
      `Invalid ${fieldName}.`
    );
  }
}

function validateOperationId(operationId) {
  if (
    typeof operationId !== "string" ||
    !operationId.trim()
  ) {
    throw createGuardError(
      "INVALID_OPERATION_ID",
      "Invalid operation ID."
    );
  }
}

function validateActiveTransaction(session) {
  if (
    !session ||
    typeof session.inTransaction !== "function" ||
    !session.inTransaction()
  ) {
    throw createGuardError(
      "ACTIVE_TRANSACTION_REQUIRED",
      "This Student operation must be committed inside an active MongoDB transaction."
    );
  }
}

// Guard creation must happen outside an existing transaction.
async function ensureStudentGuardExists(studentId) {
  try {
    await StudentDeletionGuard.updateOne(
      { student: studentId },
      {
        $setOnInsert: {
          student: studentId,
        },
      },
      {
        upsert: true,
        setDefaultsOnInsert: true,
      }
    );
  } catch (error) {
    if (error.code !== 11000) {
      throw error;
    }

    const existingGuard = await StudentDeletionGuard.exists({
      student: studentId,
    });

    if (!existingGuard) {
      throw error;
    }
  }
}

export async function prepareStudentDeletionGuards({
  studentIds,
}) {
  if (!Array.isArray(studentIds)) {
    throw createGuardError(
      "INVALID_STUDENT_IDS",
      "Student IDs must be provided as an array."
    );
  }

  // Validate original values before converting them.
  for (const studentId of studentIds) {
    validateObjectId(studentId, "Student ID");
  }

  // Normalize valid ObjectIds and remove duplicates.
  const uniqueStudentIds = [
    ...new Set(
      studentIds.map((studentId) => studentId.toString())
    ),
  ];

  for (const studentId of uniqueStudentIds) {
    await ensureStudentGuardExists(studentId);
  }

  return {
    preparedCount: uniqueStudentIds.length,
  };
}

// Acquire a lease before starting a Student-related operation.
export async function acquireStudentOperationLease({
  studentId,
  operationType,
  leaseDurationMs = DEFAULT_LEASE_DURATION_MS,
}) {
  validateObjectId(studentId, "Student ID");

  if (!ALLOWED_OPERATION_TYPES.includes(operationType)) {
    throw createGuardError(
      "INVALID_OPERATION_TYPE",
      "Invalid Student operation type."
    );
  }

  validateLeaseDuration(leaseDurationMs, "operation lease duration");

  const now = new Date();
  const operationId = randomUUID();

  await ensureStudentGuardExists(studentId);

  const result = await StudentDeletionGuard.updateOne(
    {
      student: studentId,
      deletionStatus: "active",
    },
    {
      $push: {
        operationLeases: {
          operationId,
          operationType,
          startedAt: now,
          lastHeartbeatAt: now,
          expiresAt: new Date(
            now.getTime() + leaseDurationMs
          ),
        },
      },
    },
    {
      runValidators: true,
    }
  );

  if (result.modifiedCount !== 1) {
    throw createGuardError(
      "STUDENT_DELETION_IN_PROGRESS",
      "This Student profile is being deleted. New operations are not allowed."
    );
  }

  return {
    studentId: studentId.toString(),
    operationId,
    operationType,
    leaseDurationMs,
  };
}

// Existing operations may renew during "deleting".
// They must not renew after cleanup has been claimed.
export async function heartbeatStudentOperationLease({
  studentId,
  operationId,
  leaseDurationMs = DEFAULT_LEASE_DURATION_MS,
}) {
  validateObjectId(studentId, "Student ID");
  validateOperationId(operationId);
  validateLeaseDuration(leaseDurationMs, "operation lease duration");

  const now = new Date();

  const result = await StudentDeletionGuard.updateOne(
    {
      student: studentId,
      deletionStatus: {
        $in: ["active", "deleting"],
      },
      operationLeases: {
        $elemMatch: {
          operationId,
          expiresAt: { $gt: now },
        },
      },
    },
    {
      $set: {
        "operationLeases.$.lastHeartbeatAt": now,
        "operationLeases.$.expiresAt": new Date(
          now.getTime() + leaseDurationMs
        ),
      },
    }
  );

  if (result.modifiedCount !== 1) {
    throw createGuardError(
      "OPERATION_LEASE_EXPIRED",
      "The Student operation lease has expired or cleanup has already started."
    );
  }

  return {
    renewed: true,
    expiresAt: new Date(
      now.getTime() + leaseDurationMs
    ),
  };
}

// This write MUST be in the same transaction as the operation's
// Student/document metadata writes. It serializes against cleanup claims.
export async function commitStudentOperation({
  studentId,
  operationId,
  session,
}) {
  validateObjectId(studentId, "Student ID");
  validateOperationId(operationId);
  validateActiveTransaction(session);

  const now = new Date();
  const newExpiry = new Date(
    now.getTime() + DEFAULT_LEASE_DURATION_MS
  );

  const result = await StudentDeletionGuard.updateOne(
    {
      student: studentId,
      deletionStatus: {
        $in: ["active", "deleting"],
      },
      operationLeases: {
        $elemMatch: {
          operationId,
          expiresAt: { $gt: now },
        },
      },
    },
    {
      $set: {
        "operationLeases.$.lastHeartbeatAt": now,
        "operationLeases.$.expiresAt": newExpiry,
      },
      $currentDate: {
        updatedAt: true,
      },
    },
    {
      session,
      timestamps: false,
    }
  );

  if (result.modifiedCount !== 1) {
    throw createGuardError(
      "OPERATION_COMMIT_REJECTED",
      "The Student operation lease is no longer valid, or deletion cleanup has started."
    );
  }

  return {
    committed: true,
    leaseExpiresAt: newExpiry,
  };
}

// Automatically renew a lease while an operation is running.
export function startStudentOperationLeaseHeartbeat({
  studentId,
  operationId,
  leaseDurationMs = DEFAULT_LEASE_DURATION_MS,
  heartbeatIntervalMs = Math.floor(
    leaseDurationMs / 3
  ),
}) {
  validateObjectId(studentId, "Student ID");
  validateOperationId(operationId);
  validateLeaseDuration(leaseDurationMs, "operation lease duration");

  if (
    !Number.isFinite(heartbeatIntervalMs) ||
    heartbeatIntervalMs < 500 ||
    heartbeatIntervalMs >= leaseDurationMs
  ) {
    throw createGuardError(
      "INVALID_HEARTBEAT_INTERVAL",
      "Heartbeat interval must be shorter than the lease duration."
    );
  }

  const abortController = new AbortController();

  let stopped = false;
  let heartbeatInProgress = false;
  let leaseLostError = null;
  let heartbeatPromise = Promise.resolve();

  async function renewLease() {
    if (
      stopped ||
      leaseLostError ||
      heartbeatInProgress
    ) {
      return;
    }

    heartbeatInProgress = true;

    heartbeatPromise = (async () => {
      try {
        await heartbeatStudentOperationLease({
          studentId,
          operationId,
          leaseDurationMs,
        });
      } catch (error) {
        leaseLostError = createGuardError(
          "OPERATION_LEASE_LOST",
          "The operation lease could not be renewed. Stop the operation safely."
        );

        leaseLostError.cause = error;
        abortController.abort(leaseLostError);
      } finally {
        heartbeatInProgress = false;
      }
    })();

    await heartbeatPromise;
  }

  const heartbeatTimer = setInterval(() => {
    void renewLease();
  }, heartbeatIntervalMs);

  heartbeatTimer.unref?.();

  return {
    signal: abortController.signal,

    get hasLostLease() {
      return Boolean(leaseLostError);
    },

    throwIfLeaseLost() {
      if (leaseLostError) {
        throw leaseLostError;
      }
    },

    async stop() {
      if (!stopped) {
        stopped = true;
        clearInterval(heartbeatTimer);
      }

      await heartbeatPromise;

      return {
        stopped: true,
        leaseLost: Boolean(leaseLostError),
      };
    },
  };
}

// Release an operation lease after the operation finishes or fails.
export async function releaseStudentOperationLease({
  studentId,
  operationId,
}) {
  validateObjectId(studentId, "Student ID");
  validateOperationId(operationId);

  const result = await StudentDeletionGuard.updateOne(
    {
      student: studentId,
      "operationLeases.operationId": operationId,
    },
    {
      $pull: {
        operationLeases: {
          operationId,
        },
      },
    }
  );

  return {
    released: result.modifiedCount === 1,
  };
}

// Close the operation gate using an existing guard record.
export async function beginStudentDeletion({
  studentId,
  deletionRequestId,
  session = null,
}) {
  validateObjectId(studentId, "Student ID");
  validateObjectId(deletionRequestId, "Deletion request ID");

  const options = {
    returnDocument: "after",
  };

  if (session) {
    options.session = session;
  }

  const guard = await StudentDeletionGuard.findOneAndUpdate(
    {
      student: studentId,
      deletionStatus: "active",
    },
    {
      $set: {
        deletionStatus: "deleting",
        deletionRequest: deletionRequestId,
        deletionStartedAt: new Date(),
      },
    },
    options
  );

  if (guard) {
    return guard;
  }

  const existingGuardQuery = StudentDeletionGuard.findOne({
    student: studentId,
  });

  if (session) {
    existingGuardQuery.session(session);
  }

  const existingGuard = await existingGuardQuery;

  if (
    existingGuard?.deletionRequest?.toString() ===
      deletionRequestId.toString() &&
    ["deleting", "cleaning", "completed"].includes(
      existingGuard.deletionStatus
    )
  ) {
    return existingGuard;
  }

  throw createGuardError(
    "STUDENT_DELETION_GUARD_CONFLICT",
    "Student deletion protection could not be activated. The guard may not have been prepared."
  );
}

// Atomically claim cleanup only when no unexpired operation lease exists.
// A crashed worker can be replaced after its cleanup lease expires.
export async function claimStudentDeletionCleanup({
  studentId,
  deletionRequestId,
  cleanupLeaseDurationMs = DEFAULT_CLEANUP_LEASE_DURATION_MS,
}) {
  validateObjectId(studentId, "Student ID");
  validateObjectId(deletionRequestId, "Deletion request ID");
  validateLeaseDuration(
    cleanupLeaseDurationMs,
    "cleanup lease duration"
  );

  const now = new Date();
  const cleanupLeaseToken = randomUUID();

  const guard = await StudentDeletionGuard.findOneAndUpdate(
    {
      student: studentId,
      deletionRequest: deletionRequestId,
      $or: [
        {
          deletionStatus: "deleting",
          operationLeases: {
            $not: {
              $elemMatch: {
                expiresAt: { $gt: now },
              },
            },
          },
        },
        {
          deletionStatus: "cleaning",
          $or: [
            {
              cleanupLeaseUntil: { $lte: now },
            },
            {
              cleanupLeaseUntil: null,
            },
          ],
        },
      ],
    },
    {
      $set: {
        deletionStatus: "cleaning",
        cleanupStartedAt: now,
        cleanupLeaseToken,
        cleanupLeaseUntil: new Date(
          now.getTime() + cleanupLeaseDurationMs
        ),
      },
      $pull: {
        operationLeases: {
          expiresAt: { $lte: now },
        },
      },
    },
    {
      returnDocument: "after",
      runValidators: false,
    }
  );

  if (!guard) {
    return {
      claimed: false,
      reason: "ACTIVE_OPERATIONS_OR_CLEANUP_ALREADY_CLAIMED",
    };
  }

  return {
    claimed: true,
    studentId: studentId.toString(),
    deletionRequestId: deletionRequestId.toString(),
    cleanupLeaseToken,
    cleanupLeaseUntil: guard.cleanupLeaseUntil,
  };
}

// Renew a cleanup worker's lease while it is processing deletion.
export async function heartbeatStudentDeletionCleanup({
  studentId,
  deletionRequestId,
  cleanupLeaseToken,
  cleanupLeaseDurationMs = DEFAULT_CLEANUP_LEASE_DURATION_MS,
}) {
  validateObjectId(studentId, "Student ID");
  validateObjectId(deletionRequestId, "Deletion request ID");
  validateOperationId(cleanupLeaseToken);
  validateLeaseDuration(
    cleanupLeaseDurationMs,
    "cleanup lease duration"
  );

  const now = new Date();

  const result = await StudentDeletionGuard.updateOne(
    {
      student: studentId,
      deletionRequest: deletionRequestId,
      deletionStatus: "cleaning",
      cleanupLeaseToken,
      cleanupLeaseUntil: { $gt: now },
    },
    {
      $set: {
        cleanupLeaseUntil: new Date(
          now.getTime() + cleanupLeaseDurationMs
        ),
      },
    }
  );

  if (result.modifiedCount !== 1) {
    throw createGuardError(
      "CLEANUP_LEASE_LOST",
      "The deletion cleanup lease expired or was claimed by another worker."
    );
  }

  return {
    renewed: true,
    cleanupLeaseUntil: new Date(
      now.getTime() + cleanupLeaseDurationMs
    ),
  };
}

// Release a failed cleanup attempt so another worker can retry immediately.
export async function releaseStudentDeletionCleanup({
  studentId,
  deletionRequestId,
  cleanupLeaseToken,
}) {
  validateObjectId(studentId, "Student ID");
  validateObjectId(deletionRequestId, "Deletion request ID");
  validateOperationId(cleanupLeaseToken);

  const result = await StudentDeletionGuard.updateOne(
    {
      student: studentId,
      deletionRequest: deletionRequestId,
      deletionStatus: "cleaning",
      cleanupLeaseToken,
    },
    {
      $set: {
        cleanupLeaseToken: null,
        cleanupLeaseUntil: null,
      },
    }
  );

  return {
    released: result.modifiedCount === 1,
  };
}


// Mark cleanup complete only for the current cleanup lease owner.
export async function completeStudentDeletionCleanup({
  studentId,
  deletionRequestId,
  cleanupLeaseToken,
}) {
  validateObjectId(studentId, "Student ID");
  validateObjectId(deletionRequestId, "Deletion request ID");
  validateOperationId(cleanupLeaseToken);

  const now = new Date();

  const result = await StudentDeletionGuard.updateOne(
    {
      student: studentId,
      deletionRequest: deletionRequestId,
      deletionStatus: "cleaning",
      cleanupLeaseToken,
      cleanupLeaseUntil: { $gt: now },
    },
    {
      $set: {
        deletionStatus: "completed",
        deletionCompletedAt: now,
        cleanupLeaseToken: null,
        cleanupLeaseUntil: null,
      },
    }
  );

  if (result.modifiedCount !== 1) {
    throw createGuardError(
      "CLEANUP_COMPLETION_REJECTED",
      "Cleanup cannot be marked complete because the cleanup lease is no longer valid."
    );
  }

  return {
    completed: true,
  };
}

// Report lease status without modifying or pruning the guard.
export async function getStudentDeletionOperationStatus({
  studentId,
}) {
  validateObjectId(studentId, "Student ID");

  const now = new Date();

  const guard = await StudentDeletionGuard.findOne({
    student: studentId,
  }).lean();

  if (!guard) {
    return {
      exists: false,
      deletionStatus: "active",
      activeOperationCount: 0,
      canStartCleanup: false,
    };
  }

  const activeOperationCount = (
    guard.operationLeases || []
  ).filter(
    (lease) => lease.expiresAt > now
  ).length;

  return {
    exists: true,
    deletionStatus: guard.deletionStatus,
    activeOperationCount,
    canStartCleanup:
      guard.deletionStatus === "deleting" &&
      activeOperationCount === 0,
  };
}
