
import mongoose from "mongoose";

const passwordRecoverySchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    otpHash: {
      type: String,
      required: true,
    },

    expiresAt: {
      type: Date,
      required: true,
    },

    attempts: {
      type: Number,
      default: 0,
    },

    isVerified: {
      type: Boolean,
      default: false,
    },

    isUsed: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

passwordRecoverySchema.index(
  { expiresAt: 1 },
  { expireAfterSeconds: 0 }
);

const PasswordRecovery = mongoose.model(
  "PasswordRecovery",
  passwordRecoverySchema
);

export default PasswordRecovery;
