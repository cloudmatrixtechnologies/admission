
import mongoose from "mongoose";

const collegeCategories = [
  "Engineering",
  "Arts & Science",
  "Diploma",
  "ITI",
  "Paramedical",
  "Polytechnic",
];

const placementCompanySchema = new mongoose.Schema(
  {
    companyName: {
      type: String,
      required: true,
      trim: true,
    },
    studentsPlaced: {
      type: Number,
      required: true,
      min: 0,
    },
    placementPercentage: {
      type: Number,
      required: true,
      min: 0,
      max: 100,
    },
  },
  { _id: false }
);

const placementYearSchema = new mongoose.Schema(
  {
    year: {
      type: Number,
      required: true,
      min: 2000,
    },
    totalEligibleStudents: {
      type: Number,
      required: true,
      min: 0,
    },
    companies: {
      type: [placementCompanySchema],
      default: [],
    },
  },
  { _id: false }
);

// College course offering details.
const collegeCourseSchema = new mongoose.Schema(
  {
    course: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Course",
      required: true,
    },
    courseFees: {
      type: Number,
      min: 0,
      default: 0,
    },
    availableSeats: {
      type: Number,
      min: 0,
      default: 0,
    },
    eligibility: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: "",
    },
    courseDescription: {
      type: String,
      trim: true,
      maxlength: 2000,
      default: "",
    },
    status: {
      type: String,
      enum: ["active", "inactive"],
      default: "active",
    },
  },
  { timestamps: true }
);

// College facilities details.
const collegeFacilitySchema = new mongoose.Schema(
  {
    facilityName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 150,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: "",
    },
    available: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

const collegeSchema = new mongoose.Schema(
  {
    collegeName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },
    category: {
      type: String,
      required: true,
      enum: collegeCategories,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 3000,
    },
    address: {
      type: String,
      required: true,
      trim: true,
      maxlength: 500,
    },
    district: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    state: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    pincode: {
      type: String,
      trim: true,
      match: [/^[0-9]{6}$/, "Enter a valid 6-digit pincode."],
    },
    contactPerson: {
      type: String,
      trim: true,
      maxlength: 100,
    },
    mobileNumber: {
      type: String,
      trim: true,
      match: [/^\+?[0-9]{10,15}$/, "Enter a valid mobile number."],
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      maxlength: 254,
    },
    website: {
      type: String,
      trim: true,
      maxlength: 500,
    },
    establishedYear: {
      type: Number,
      min: 1800,
      max: new Date().getFullYear(),
    },
    affiliation: {
      type: String,
      trim: true,
      maxlength: 200,
    },

    // Courses offered by this college.
    coursesOffered: {
      type: [collegeCourseSchema],
      default: [],
    },

    // Facilities available in this college.
    facilities: {
      type: [collegeFacilitySchema],
      default: [],
    },

    placementRecords: {
      type: [placementYearSchema],
      default: [],
    },
    thumbnailImage: {
      type: String,
      trim: true,
      default: null,
    },
    coverImage: {
      type: String,
      trim: true,
      default: null,
    },
    galleryImages: {
      type: [String],
      default: [],
    },
    collegeAdmin: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      immutable: true,
    },
    approvalStatus: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default: "pending",
      index: true,
    },
    approvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    approvedAt: {
      type: Date,
      default: null,
    },
    rejectionReason: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: null,
    },
    submittedAt: {
      type: Date,
      default: Date.now,
    },
    status: {
      type: String,
      enum: ["active", "inactive"],
      default: "active",
    },
    visibility: {
      type: String,
      enum: ["draft", "published"],
      default: "draft",
    },
  },
  {
    timestamps: true,
    strict: "throw",
  }
);

collegeSchema.index({
  category: 1,
  approvalStatus: 1,
  visibility: 1,
  status: 1,
});

collegeSchema.index({
  collegeAdmin: 1,
  createdAt: -1,
});

collegeSchema.index({
  approvalStatus: 1,
  submittedAt: -1,
});

collegeSchema.index({
  "coursesOffered.course": 1,
});

const College = mongoose.model("College", collegeSchema);

export default College;
