
import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    // Optional during basic registration.
    // Parent details will be collected during the application stage.
    fullName: {
      type: String,
      trim: true,
      maxlength: 100,
    },

    // Store the normalized mobile number, such as +919876543210.
    mobileNumber: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },

    // Always assigned and validated by the backend.
    role: {
      type: String,
      required: true,
      enum: [
        "parent",
        "student",
        "superAdmin",
        "managerAdmin",
        "telecaller",
        "collegeAdmin",
        "consultationAdmin",
      ],
      immutable: true,
    },

    // Never store plaintext passwords.
    passwordHash: {
      type: String,
      required: true,
      select: false,
    },

    mobileVerifiedAt: {
      type: Date,
      default: null,
    },

    status: {
      type: String,
      enum: ["pending", "active", "blocked"],
      default: "pending",
    },

    passwordChangedAt: {
      type: Date,
      default: null,
    },

    // Consecutive incorrect login password attempts.
    failedLoginAttempts: {
      type: Number,
      default: 0,
      min: 0,
      select: false,
    },

    // Temporary login cooldown expiration time.
    loginLockedUntil: {
      type: Date,
      default: null,
      select: false,
    },
  },
  {
    timestamps: true,
    strict: "throw",
  }
);

const User = mongoose.model("User", userSchema);

export default User;
