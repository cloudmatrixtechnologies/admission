
import mongoose from "mongoose";

const telecallerSchedulerLockSchema = new mongoose.Schema(
  {
    lockName: {
      type: String,
      required: true,
      unique: true,
    },

    lockedUntil: {
      type: Date,
      required: true,
    },

    lockedAt: {
      type: Date,
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

telecallerSchedulerLockSchema.index(
  { lockedUntil: 1 },
  { expireAfterSeconds: 0 }
);

const TelecallerSchedulerLock =
  mongoose.model(
    "TelecallerSchedulerLock",
    telecallerSchedulerLockSchema
  );

export default TelecallerSchedulerLock;
