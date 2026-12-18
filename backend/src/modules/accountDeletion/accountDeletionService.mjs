
import mongoose from "mongoose";

import User from "../users/userModel.mjs";
import Student from "../students/studentModel.mjs";
import AccountDeletionRequest from "./accountDeletionModel.mjs";
import AccountDeletionLock from "./accountDeletionLockModel.mjs";
import {
  prepareStudentDeletionGuards,
} from "./studentDeletionGuardService.mjs";

const CONFIRMATION_WINDOW_DAYS = 7;
const MILLISECONDS_PER_DAY = 24 * 60 * 60 * 1000;

function createServiceError(code, message) {
  const error = new Error(message);
  error.code = code;
  return error;
}

async function releaseStaleDeletionLocks(userIds, session) {
  const existingLocks = await AccountDeletionLock.find({
    user: { $in: userIds },
  })
    .select("deletionRequest")
    .session(session)
    .lean();

  if (existingLocks.length === 0) {
    return;
  }

  const deletionRequestIds = [
    ...new Map(
      existingLocks.map((lock) => [
        lock.deletionRequest.toString(),
        lock.deletionRequest,
      ])
    ).values(),
  ];

  const existingRequests = await AccountDeletionRequest.find({
    _id: { $in: deletionRequestIds },
  })
    .select("_id status confirmationExpiresAt")
    .session(session)
    .lean();

  const requestsById = new Map(
    existingRequests.map((request) => [
      request._id.toString(),
      request,
    ])
  );

  const now = new Date();
  const expiredPendingRequestIds = [];
  const releasableRequestIds = [];

  for (const lock of existingLocks) {
    const request = requestsById.get(
      lock.deletionRequest.toString()
    );

    if (!request) {
      throw createServiceError(
        "DELETION_LOCK_INCONSISTENCY",
        "An account-deletion lock references a missing request."
      );
    }

    if (
      request.status === "pendingConfirmation" &&
      request.confirmationExpiresAt <= now
    ) {
      expiredPendingRequestIds.push(request._id);
      releasableRequestIds.push(request._id);
      continue;
    }

    if (
      ["cancelled", "expired", "completed"].includes(
        request.status
      )
    ) {
      releasableRequestIds.push(request._id);
    }
  }

  const uniqueExpiredRequestIds = [
    ...new Map(
      expiredPendingRequestIds.map((id) => [
        id.toString(),
        id,
      ])
    ).values(),
  ];

  if (uniqueExpiredRequestIds.length > 0) {
    await AccountDeletionRequest.updateMany(
      {
        _id: { $in: uniqueExpiredRequestIds },
        status: "pendingConfirmation",
        confirmationExpiresAt: { $lte: now },
      },
      {
        $set: {
          status: "expired",
          expiredAt: now,
        },
      },
      { session }
    );
  }

  const uniqueReleasableRequestIds = [
    ...new Map(
      releasableRequestIds.map((id) => [
        id.toString(),
        id,
      ])
    ).values(),
  ];

  if (uniqueReleasableRequestIds.length > 0) {
    await AccountDeletionLock.deleteMany(
      {
        deletionRequest: {
          $in: uniqueReleasableRequestIds,
        },
      },
      { session }
    );
  }
}


export async function createDeletionRequest({
  requestedBy,
  deletionType,
}) {
  if (!mongoose.isValidObjectId(requestedBy)) {
    throw createServiceError(
      "INVALID_REQUESTER",
      "The authenticated user ID is invalid."
    );
  }

  if (!["parent", "student"].includes(deletionType)) {
    throw createServiceError(
      "INVALID_DELETION_TYPE",
      "The deletion type must be parent or student."
    );
  }

  // Step 1: Read the account and affected Student profiles
  // before opening the MongoDB transaction.
  const preflightRequester = await User.findById(requestedBy)
    .select("_id role status")
    .lean();

  if (
    !preflightRequester ||
    preflightRequester.status !== "active"
  ) {
    throw createServiceError(
      "REQUESTER_NOT_ACTIVE",
      "The account is not active."
    );
  }

  if (preflightRequester.role !== deletionType) {
    throw createServiceError(
      "ROLE_MISMATCH",
      "The deletion type does not match the authenticated account."
    );
  }

  let preparedStudentIds = [];

  if (deletionType === "parent") {
    const studentRecords = await Student.find({
      parentUser: preflightRequester._id,
    })
      .select("_id")
      .lean();

    preparedStudentIds = studentRecords.map(
      (student) => student._id.toString()
    );
  }

  if (deletionType === "student") {
    const studentRecords = await Student.find({
      studentUser: preflightRequester._id,
    })
      .select("_id")
      .lean();

    if (studentRecords.length !== 1) {
      throw createServiceError(
        "STUDENT_PROFILE_NOT_FOUND",
        "The Student account must have exactly one linked Student profile."
      );
    }

    preparedStudentIds = [
      studentRecords[0]._id.toString(),
    ];
  }

  // Step 2: Prepare guard records outside the transaction.
  // Guards remain active, so normal Student operations continue.
  await prepareStudentDeletionGuards({
    studentIds: preparedStudentIds,
  });

  // Step 3: Start the transaction and recheck all relationships.
  const session = await mongoose.startSession();
  let createdRequest = null;

  try {
    await session.withTransaction(async () => {
      const requester = await User.findById(requestedBy)
        .select("_id role status")
        .session(session)
        .lean();

      if (!requester || requester.status !== "active") {
        throw createServiceError(
          "REQUESTER_NOT_ACTIVE",
          "The account is not active."
        );
      }

      if (requester.role !== deletionType) {
        throw createServiceError(
          "ROLE_MISMATCH",
          "The deletion type does not match the authenticated account."
        );
      }

      let affectedStudentIds = [];
      let affectedUserIds = [requester._id];

      if (deletionType === "parent") {
        const studentRecords = await Student.find({
          parentUser: requester._id,
        })
          .select("_id studentUser")
          .session(session)
          .lean();

        affectedStudentIds = studentRecords.map(
          (student) => student._id
        );

        const linkedStudentUserIds = [
          ...new Map(
            studentRecords
              .filter((student) => student.studentUser)
              .map((student) => [
                student.studentUser.toString(),
                student.studentUser,
              ])
          ).values(),
        ];

        if (linkedStudentUserIds.length > 0) {
          const linkedStudentUsers = await User.find({
            _id: { $in: linkedStudentUserIds },
          })
            .select("_id role")
            .session(session)
            .lean();

          const validStudentUserIds = new Set(
            linkedStudentUsers
              .filter((user) => user.role === "student")
              .map((user) => user._id.toString())
          );

          const allLinkedAccountsExist =
            linkedStudentUserIds.every((userId) =>
              validStudentUserIds.has(userId.toString())
            );

          if (!allLinkedAccountsExist) {
            throw createServiceError(
              "LINKED_ACCOUNT_INCONSISTENCY",
              "A linked Student account is missing or has an unexpected role."
            );
          }
        }

        affectedUserIds = [
          requester._id,
          ...linkedStudentUserIds,
        ];
      }

      if (deletionType === "student") {
        const studentRecords = await Student.find({
          studentUser: requester._id,
        })
          .select("_id")
          .session(session)
          .lean();

        if (studentRecords.length !== 1) {
          throw createServiceError(
            "STUDENT_PROFILE_NOT_FOUND",
            "The Student account must have exactly one linked Student profile."
          );
        }

        affectedStudentIds = [studentRecords[0]._id];
      }

      // Ensure the Student profiles have not changed since
      // their guard records were prepared.
      const currentStudentIds = affectedStudentIds
        .map((studentId) => studentId.toString())
        .sort();

      const expectedStudentIds = [
        ...preparedStudentIds,
      ].sort();

      const studentListsMatch =
        currentStudentIds.length === expectedStudentIds.length &&
        currentStudentIds.every(
          (studentId, index) =>
            studentId === expectedStudentIds[index]
        );

      if (!studentListsMatch) {
        throw createServiceError(
          "LINKED_ACCOUNT_INCONSISTENCY",
          "Student profiles changed while preparing deletion guards."
        );
      }

      // Remove locks left by terminal or expired requests.
      await releaseStaleDeletionLocks(
        affectedUserIds,
        session
      );

      const confirmationExpiresAt = new Date(
        Date.now() +
          CONFIRMATION_WINDOW_DAYS * MILLISECONDS_PER_DAY
      );

      const deletionRequest = new AccountDeletionRequest({
        requestedBy: requester._id,
        deletionType,
        affectedUserIds,
        affectedStudentIds,
        confirmationExpiresAt,
      });

      await deletionRequest.save({ session });

      const lockRecords = affectedUserIds.map((userId) => ({
        user: userId,
        deletionRequest: deletionRequest._id,
      }));

      await AccountDeletionLock.insertMany(lockRecords, {
        session,
        ordered: true,
      });

      createdRequest = deletionRequest;
    });

    if (!createdRequest) {
      throw createServiceError(
        "REQUEST_CREATION_FAILED",
        "The deletion request could not be created."
      );
    }

    return createdRequest.toObject();
  } catch (error) {
    if (error.code === 11000) {
      throw createServiceError(
        "ACCOUNT_ALREADY_HAS_DELETION_REQUEST",
        "At least one affected account already has an active deletion request."
      );
    }

    throw error;
  } finally {
    await session.endSession();
  }
}


// Cancel a pending account-deletion request.

export async function cancelDeletionRequest({
  requestId,
  requestedBy,
}) {
  if (
    !mongoose.isValidObjectId(requestId) ||
    !mongoose.isValidObjectId(requestedBy)
  ) {
    throw createServiceError(
      "INVALID_CANCELLATION_REQUEST",
      "The cancellation request is invalid."
    );
  }

  const session = await mongoose.startSession();
  let cancellationResult = null;

  try {
    await session.withTransaction(async () => {
      const now = new Date();

      // Use lean() to avoid hydrating immutable array fields.
      const deletionRequest =
        await AccountDeletionRequest.findOne({
          _id: requestId,
          requestedBy,
        })
          .session(session)
          .lean();

      if (!deletionRequest) {
        throw createServiceError(
          "DELETION_REQUEST_NOT_FOUND",
          "The deletion request was not found."
        );
      }

      if (deletionRequest.status !== "pendingConfirmation") {
        throw createServiceError(
          "DELETION_REQUEST_NOT_CANCELLABLE",
          "Only pending deletion requests can be cancelled."
        );
      }

      const isExpired =
        deletionRequest.confirmationExpiresAt <= now;

      const newStatus = isExpired ? "expired" : "cancelled";

      const updateFields = isExpired
        ? {
            status: "expired",
            expiredAt: now,
          }
        : {
            status: "cancelled",
            cancelledAt: now,
          };

      const updateResult =
        await AccountDeletionRequest.updateOne(
          {
            _id: requestId,
            requestedBy,
            status: "pendingConfirmation",
          },
          {
            $set: updateFields,
          },
          { session }
        );

      if (updateResult.modifiedCount !== 1) {
        throw createServiceError(
          "CANCELLATION_CONFLICT",
          "The deletion request changed before cancellation completed."
        );
      }

      await AccountDeletionLock.deleteMany(
        { deletionRequest: requestId },
        { session }
      );

      cancellationResult = {
        status: newStatus,
        requestId: deletionRequest._id,
      };
    });

    if (!cancellationResult) {
      throw createServiceError(
        "CANCELLATION_FAILED",
        "The deletion request could not be cancelled."
      );
    }

    return cancellationResult;
  } finally {
    await session.endSession();
  }
}



const EXPIRY_BATCH_SIZE = 100;

// Expire pending requests and release their account locks.
export async function expirePendingDeletionRequests() {
  const session = await mongoose.startSession();
  let expiredCount = 0;

  try {
    await session.withTransaction(async () => {
      const now = new Date();

      const expiredRequests = await AccountDeletionRequest.find({
        status: "pendingConfirmation",
        confirmationExpiresAt: { $lte: now },
      })
        .select("_id")
        .sort({ confirmationExpiresAt: 1 })
        .limit(EXPIRY_BATCH_SIZE)
        .session(session)
        .lean();

      if (expiredRequests.length === 0) {
        expiredCount = 0;
        return;
      }

      const expiredRequestIds = expiredRequests.map(
        (request) => request._id
      );

      const updateResult = await AccountDeletionRequest.updateMany(
        {
          _id: { $in: expiredRequestIds },
          status: "pendingConfirmation",
          confirmationExpiresAt: { $lte: now },
        },
        {
          $set: {
            status: "expired",
            expiredAt: now,
          },
        },
        { session }
      );

      await AccountDeletionLock.deleteMany(
        {
          deletionRequest: { $in: expiredRequestIds },
        },
        { session }
      );

      expiredCount = updateResult.modifiedCount;
    });

    return {
      expiredCount,
    };
  } finally {
    await session.endSession();
  }
}
