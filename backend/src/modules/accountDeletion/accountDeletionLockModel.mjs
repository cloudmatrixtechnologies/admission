
import mongoose from "mongoose";

const accountDeletionLockSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
      immutable: true,
    },
    deletionRequest: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "AccountDeletionRequest",
      required: true,
      immutable: true,
    },
  },
  {
    timestamps: true,
    strict: "throw",
  }
);

const AccountDeletionLock = mongoose.model(
  "AccountDeletionLock",
  accountDeletionLockSchema
);

export default AccountDeletionLock;
