
import mongoose from "mongoose";

const applicationSchema = new mongoose.Schema(
  {
    applicationId: {
      type: String,
      unique: true,
      sparse: true,
      trim: true,
    },

    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Student",
      required: true,
      index: true,
    },

    college: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "College",
      required: true,
      index: true,
    },

    course: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Course",
      required: true,
      index: true,
    },

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    createdByRole: {
      type: String,
      enum: [
        "student",
        "parent",
        "telecaller",
        "superAdmin",
      ],
      required: true,
    },

    applicationStatus: {
      type: String,
      enum: [
        "pending",
        "under_review",
        "approved",
        "rejected",
        "cancelled",
      ],
      default: "pending",
      index: true,
    },

    remarks: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: "",
    },

    appliedAt: {
      type: Date,
      default: Date.now,
    },

    statusUpdatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    statusUpdatedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    strict: "throw",
  }
);

// Prevent duplicate applications for the same student,
// college and course.
applicationSchema.index(
  {
    student: 1,
    college: 1,
    course: 1,
  },
  {
    unique: true,
  }
);

// Generate application ID.
applicationSchema.pre("validate", function () {
  if (this.isNew && !this.applicationId) {
    const randomCode = Math.floor(
      100000 + Math.random() * 900000
    );

    this.applicationId =
      `APP-${new Date().getFullYear()}-${randomCode}`;
  }
});

const Application = mongoose.model(
  "Application",
  applicationSchema
);

export default Application;
