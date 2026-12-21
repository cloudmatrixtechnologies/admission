
import mongoose from "mongoose";

const operationLeaseSchema = new mongoose.Schema(
  {
    operationId: {
      type: String,
      required: true,
    },
    operationType: {
      type: String,
      required: true,
      enum: [
        "photoUpload",
        "documentUpload",
        "documentRecovery",
      ],
    },
    startedAt: {
      type: Date,
      required: true,
      default: Date.now,
    },
    lastHeartbeatAt: {
      type: Date,
      required: true,
      default: Date.now,
    },
    expiresAt: {
      type: Date,
      required: true,
    },
  },
  {
    _id: false,
    strict: "throw",
  }
);

const studentDeletionGuardSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Student",
      required: true,
      unique: true,
      immutable: true,
    },
    deletionRequest: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "AccountDeletionRequest",
      default: null,
    },
    deletionStatus: {
      type: String,
      required: true,
      enum: [
        "active",
        "deleting",
        "cleaning",
        "completed",
      ],
      default: "active",
    },
    deletionStartedAt: {
      type: Date,
      default: null,
    },
    cleanupStartedAt: {
      type: Date,
      default: null,
    },
    cleanupLeaseToken: {
      type: String,
      default: null,
    },
    cleanupLeaseUntil: {
      type: Date,
      default: null,
    },
    deletionCompletedAt: {
      type: Date,
      default: null,
    },
    operationLeases: {
      type: [operationLeaseSchema],
      default: [],
    },
  },
  {
    timestamps: true,
    strict: "throw",
  }
);

studentDeletionGuardSchema.index({
  deletionStatus: 1,
  "operationLeases.expiresAt": 1,
});

studentDeletionGuardSchema.index({
  deletionStatus: 1,
  cleanupLeaseUntil: 1,
});

const StudentDeletionGuard = mongoose.model(
  "StudentDeletionGuard",
  studentDeletionGuardSchema
);

export default StudentDeletionGuard;
