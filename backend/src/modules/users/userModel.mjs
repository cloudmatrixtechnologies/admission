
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
        "collegeStaff",
        "consultationAdmin",
        "consultationStaff",
      ],
      immutable: true,
    },

    // College associated with the staff account.
    college: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "College",
      default: null,
      required: function () {
        return this.role === "collegeStaff";
      },
      immutable: true,
    },

    // College Admin who created the staff account.
   createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    default: null,
    required: function () {
        return ["collegeStaff", "consultationStaff"].includes(this.role);
    },
},

    // Permissions assigned to college staff by the college admin.
   permissions: {
  viewAllLeads: {
    type: Boolean,
    default: false,
  },
  viewAssignedLeads: {
    type: Boolean,
    default: false,
  },
  updateLeads: {
    type: Boolean,
    default: false,
  },
  acceptCollegeLeads: {
    type: Boolean,
    default: false,
  },
  acceptConsultationLeads: {
    type: Boolean,
    default: false,
  },
  viewStudents: {
    type: Boolean,
    default: false,
  },
  viewCertificates: {
    type: Boolean,
    default: false,
  },
  manageFollowUps: {
    type: Boolean,
    default: false,
  },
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
      enum: ["pending", "active", "blocked", "deletionPending"],
      default: "pending",
    },

    passwordChangedAt: {
  type: Date,
  default: null,
},

mustChangePassword: {
  type: Boolean,
  default: function () {
    return [
      "superAdmin",
      "managerAdmin",
      "telecaller",
      "collegeAdmin",
      "collegeStaff",
      "consultationAdmin",
      "consultationStaff",
    ].includes(this.role);
  },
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

userSchema.index(
  { mobileNumber: 1, role: 1 },
  { unique: true }
);


// College staff lookup index.
userSchema.index({ college: 1, role: 1, status: 1 });

const User = mongoose.model("User", userSchema);

export default User;
