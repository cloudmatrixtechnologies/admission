
import mongoose from "mongoose";

const accountDeletionRequestSchema = new mongoose.Schema(
  {
    requestedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      immutable: true,
    },

    deletionType: {
      type: String,
      enum: ["parent", "student"],
      required: true,
      immutable: true,
    },

    status: {
      type: String,
      enum: [
        "pendingConfirmation",
        "confirmed",
        "processing",
        "partiallyCompleted",
        "completed",
        "cancelled",
        "expired",
        "failed",
      ],
      default: "pendingConfirmation",
      required: true,
    },

    affectedUserIds: {
  type: [
    {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
  ],
  default: [],
  immutable: true,
},

affectedStudentIds: {
  type: [
    {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Student",
    },
  ],
  default: [],
  immutable: true,
},

    requestedAt: {
      type: Date,
      required: true,
      default: Date.now,
      immutable: true,
    },

    confirmationExpiresAt: {
      type: Date,
      required: true,
    },

    confirmedAt: {
      type: Date,
      default: null,
    },

    processingStartedAt: {
      type: Date,
      default: null,
    },

    cleanupLeaseToken: {
      type: String,
      default: null,
    },

    cleanupLeaseExpiresAt: {
      type: Date,
      default: null,
    },

    completedAt: {
      type: Date,
      default: null,
    },

    cancelledAt: {
      type: Date,
      default: null,
    },

    expiredAt: {
      type: Date,
      default: null,
    },

    lastError: {
      type: String,
      default: null,
      maxlength: 1000,
    },

    cleanupProgress: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
  },
  {
    timestamps: true,
    strict: "throw",
  }
);

accountDeletionRequestSchema.index({
  requestedBy: 1,
  status: 1,
});

accountDeletionRequestSchema.index({
  status: 1,
  confirmationExpiresAt: 1,
});

accountDeletionRequestSchema.index({
  status: 1,
  cleanupLeaseExpiresAt: 1,
});

const AccountDeletionRequest = mongoose.model(
  "AccountDeletionRequest",
  accountDeletionRequestSchema
);

export default AccountDeletionRequest;
