
import mongoose from "mongoose";
import { randomInt } from "node:crypto";

// Generate a readable, random Student ID.
const studentIdCharacters = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function generateStudentId() {
  let uniqueCode = "";

  for (let i = 0; i < 6; i += 1) {
    uniqueCode += studentIdCharacters[
      randomInt(0, studentIdCharacters.length)
    ];
  }

  return `ADM-${new Date().getFullYear()}-${uniqueCode}`;
}

// Reusable subject-wise marks schema.
const subjectMarkSchema = new mongoose.Schema(
  {
    subjectName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    marksObtained: {
      type: Number,
      required: true,
      min: 0,
    },
    maximumMarks: {
      type: Number,
      required: true,
      min: 1,
    },
  },
  {
    _id: false,
    strict: "throw",
  }
);

subjectMarkSchema.pre("validate", function () {
  if (
    this.marksObtained != null &&
    this.maximumMarks != null &&
    this.marksObtained > this.maximumMarks
  ) {
    this.invalidate(
      "marksObtained",
      "Marks obtained cannot exceed maximum marks."
    );
  }
});

// Shared validation for semester, year and professional-phase results.
function createHigherEducationResultSchema(periodField, periodLabel) {
  const resultSchema = new mongoose.Schema(
    {
      [periodField]: {
        type: Number,
        required: true,
        min: 1,
      },

      ...(periodField === "phaseNumber"
        ? {
          phaseName: {
            type: String,
            trim: true,
            maxlength: 100,
          },
        }
        : {}),

      sgpa: {
        type: Number,
        min: 0,
      },

      cgpa: {
        type: Number,
        min: 0,
      },

      maximumGradePoint: {
        type: Number,
        min: 0.01,
      },

      gradingScale: {
        type: Number,
        min: 0.01,
      },

      marksObtained: {
        type: Number,
        min: 0,
      },

      maximumMarks: {
        type: Number,
        min: 1,
      },

      // Optional percentage for this period.
      percentage: {
        type: Number,
        min: 0,
        max: 100,
      },

      // Optional subject-wise marks for this period.
      subjectMarks: {
        type: [subjectMarkSchema],
        default: [],
      },

      // Historical arrear details.
      hasArrear: {
        type: Boolean,
        default: false,
      },

      arrearCount: {
        type: Number,
        min: 0,
        default: 0,
      },
    },
    {
      _id: false,
      strict: "throw",
    }
  );

  resultSchema.pre("validate", function () {
    const hasMarksObtained = this.marksObtained != null;
    const hasMaximumMarks = this.maximumMarks != null;

    // Both overall marks fields must be entered together.
    if (hasMarksObtained !== hasMaximumMarks) {
      this.invalidate(
        "maximumMarks",
        `Enter both marks obtained and maximum marks for a ${periodLabel} result.`
      );
    }

    // Obtained marks cannot exceed maximum marks.
    if (
      hasMarksObtained &&
      hasMaximumMarks &&
      this.marksObtained > this.maximumMarks
    ) {
      this.invalidate(
        "marksObtained",
        "Marks obtained cannot exceed maximum marks."
      );
    }

    const hasSubjectMarks =
      Array.isArray(this.subjectMarks) &&
      this.subjectMarks.length > 0;

    // At least one type of result information is required.
    if (
      this.sgpa == null &&
      this.cgpa == null &&
      !hasMarksObtained &&
      !hasMaximumMarks &&
      this.percentage == null &&
      !hasSubjectMarks
    ) {
      this.invalidate(
        "sgpa",
        `Enter SGPA, CGPA, overall marks, percentage, or subject-wise marks for a ${periodLabel} result.`
      );
    }

    // Validate against the institution's maximum grade point.
    if (this.maximumGradePoint != null) {
      if (
        this.sgpa != null &&
        this.sgpa > this.maximumGradePoint
      ) {
        this.invalidate(
          "sgpa",
          "SGPA cannot exceed the maximum grade point."
        );
      }

      if (
        this.cgpa != null &&
        this.cgpa > this.maximumGradePoint
      ) {
        this.invalidate(
          "cgpa",
          "CGPA cannot exceed the maximum grade point."
        );
      }
    }

    // Historical arrear validation.
    if (this.hasArrear && this.arrearCount < 1) {
      this.invalidate(
        "arrearCount",
        "Arrear count must be at least 1 when the result has arrears."
      );
    }

    if (!this.hasArrear && this.arrearCount > 0) {
      this.invalidate(
        "hasArrear",
        "Set hasArrear to true when arrear count is greater than 0."
      );
    }
  });

  return resultSchema;
}

// Three supported higher-education result structures.
const semesterResultSchema = createHigherEducationResultSchema(
  "semesterNumber",
  "semester"
);

const yearResultSchema = createHigherEducationResultSchema(
  "yearNumber",
  "year"
);

const professionalPhaseResultSchema = createHigherEducationResultSchema(
  "phaseNumber",
  "professional phase"
);

// Preserve the existing academic schema for API compatibility.
const academicSchema = new mongoose.Schema(
  {
    currentEducationLevel: {
      type: String,
      enum: ["9th", "10th", "11th", "12th", "diploma", "iti"],
    },

    board: {
      type: String,
      enum: ["state_board", "cbse", "icse", "other"],
    },

    streamOrGroup: {
      type: String,
      trim: true,
      maxlength: 100,
    },

    marksDetails: {
      type: [
        new mongoose.Schema(
          {
            subjectName: {
              type: String,
              required: true,
              trim: true,
              maxlength: 100,
            },
            marksObtained: {
              type: Number,
              required: true,
              min: 0,
            },
            maximumMarks: {
              type: Number,
              required: true,
              min: 1,
            },
            percentage: {
              type: Number,
              min: 0,
              max: 100,
            },
          },
          {
            _id: false,
            strict: "throw",
          }
        ),
      ],
      default: [],
    },

    higherEducationPath: {
      type: String,
      enum: ["polytechnic", "iti"],
    },

    courseName: {
      type: String,
      trim: true,
      maxlength: 150,
    },

    courseDuration: {
      type: String,
      trim: true,
      maxlength: 50,
    },

    semesterMarks: {
      type: [
        new mongoose.Schema(
          {
            semester: {
              type: Number,
              required: true,
              min: 1,
            },
            subjectName: {
              type: String,
              required: true,
              trim: true,
              maxlength: 100,
            },
            marksObtained: {
              type: Number,
              required: true,
              min: 0,
            },
            maximumMarks: {
              type: Number,
              required: true,
              min: 1,
            },
            percentage: {
              type: Number,
              min: 0,
              max: 100,
            },
          },
          {
            _id: false,
            strict: "throw",
          }
        ),
      ],
      default: [],
    },
  },
  {
    _id: false,
    strict: "throw",
  }
);

// One record represents one qualification or education course.
const educationRecordSchema = new mongoose.Schema(
  {
    educationLevel: {
      type: String,
      required: true,
      enum: ["school", "diploma", "iti", "ug", "pg"],
    },

    schoolClass: {
      type: String,
      enum: ["below9th", "9th", "10th", "11th", "12th"],
    },

    status: {
      type: String,
      required: true,
      enum: ["completed", "currentlyStudying", "discontinued"],
    },

    qualificationName: {
      type: String,
      trim: true,
      maxlength: 150,
    },

    courseName: {
      type: String,
      trim: true,
      maxlength: 150,
    },

    streamOrGroup: {
      type: String,
      trim: true,
      maxlength: 100,
    },

    boardOrUniversity: {
      type: String,
      trim: true,
      maxlength: 200,
    },

    institutionName: {
      type: String,
      trim: true,
      maxlength: 200,
    },

    startYear: {
      type: Number,
      min: 1900,
      max: 2100,
    },

    completionYear: {
      type: Number,
      min: 1900,
      max: 2100,
    },

    totalMarksObtained: {
      type: Number,
      min: 0,
    },

    maximumTotalMarks: {
      type: Number,
      min: 1,
    },

    percentage: {
      type: Number,
      min: 0,
      max: 100,
    },

    cgpa: {
      type: Number,
      min: 0,
    },

    gradingScale: {
      type: Number,
      min: 0.01,
    },

    // School subject-wise marks.
    subjectMarks: {
      type: [subjectMarkSchema],
      default: [],
    },

    // Current pending arrears for this qualification.
    hasCurrentArrear: {
      type: Boolean,
      default: false,
    },

    currentArrearCount: {
      type: Number,
      min: 0,
      default: 0,
    },

    resultStructure: {
      type: String,
      enum: ["semester", "year", "professionalPhase"],
    },

    semesterResults: {
      type: [semesterResultSchema],
      default: [],
    },

    yearResults: {
      type: [yearResultSchema],
      default: [],
    },

    professionalPhaseResults: {
      type: [professionalPhaseResultSchema],
      default: [],
    },
  },
  {
    timestamps: true,
    strict: "throw",
  }
);

educationRecordSchema.pre("validate", function () {
  const isSchool = this.educationLevel === "school";

  const semesterResults = this.semesterResults || [];
  const yearResults = this.yearResults || [];
  const professionalPhaseResults =
    this.professionalPhaseResults || [];

  const hasSemesterResults = semesterResults.length > 0;
  const hasYearResults = yearResults.length > 0;
  const hasProfessionalPhaseResults =
    professionalPhaseResults.length > 0;

  // School records must have a school class.
  if (isSchool && !this.schoolClass) {
    this.invalidate(
      "schoolClass",
      "School class is required for school education."
    );
  }

  // Higher education records must not contain a school class.
  if (!isSchool && this.schoolClass != null) {
    this.invalidate(
      "schoolClass",
      "School class is only allowed for school education."
    );
  }

  // School records cannot contain higher-education result structures.
  if (isSchool) {
    if (this.resultStructure != null) {
      this.invalidate(
        "resultStructure",
        "Result structure is only allowed for higher education."
      );
    }

    if (
      hasSemesterResults ||
      hasYearResults ||
      hasProfessionalPhaseResults
    ) {
      this.invalidate(
        "semesterResults",
        "Higher-education results are not allowed in school records."
      );
    }
  }

  // Preserve compatibility with existing semester records.
  if (
    !isSchool &&
    !this.resultStructure &&
    hasSemesterResults &&
    !hasYearResults &&
    !hasProfessionalPhaseResults
  ) {
    this.resultStructure = "semester";
  }

  // Check that the selected structure matches the result array.
  if (!isSchool) {
    if (
      this.resultStructure === "semester" &&
      (hasYearResults || hasProfessionalPhaseResults)
    ) {
      this.invalidate(
        "resultStructure",
        "Only semester results are allowed when result structure is semester."
      );
    }

    if (
      this.resultStructure === "year" &&
      (hasSemesterResults || hasProfessionalPhaseResults)
    ) {
      this.invalidate(
        "resultStructure",
        "Only year results are allowed when result structure is year."
      );
    }

    if (
      this.resultStructure === "professionalPhase" &&
      (hasSemesterResults || hasYearResults)
    ) {
      this.invalidate(
        "resultStructure",
        "Only professional-phase results are allowed when result structure is professionalPhase."
      );
    }

    if (
      (hasSemesterResults ||
        hasYearResults ||
        hasProfessionalPhaseResults) &&
      !this.resultStructure
    ) {
      this.invalidate(
        "resultStructure",
        "Select a result structure before entering higher-education results."
      );
    }
  }

  const hasTotalMarksObtained =
    this.totalMarksObtained != null;

  const hasMaximumTotalMarks =
    this.maximumTotalMarks != null;

  const hasSubjectMarks =
    Array.isArray(this.subjectMarks) &&
    this.subjectMarks.length > 0;

  // Percentage alone is allowed for optional school results.
  // If actual marks are entered, require complete subject and total marks.
  const hasSchoolMarks =
    hasSubjectMarks ||
    hasTotalMarksObtained ||
    hasMaximumTotalMarks;

  if (isSchool) {
    const isBelow9th = this.schoolClass === "below9th";
    const is9th = this.schoolClass === "9th";
    const is10th = this.schoolClass === "10th";
    const is11th = this.schoolClass === "11th";
    const is12th = this.schoolClass === "12th";

    // Below 9th: marks are not collected.
    if (isBelow9th && (hasSchoolMarks || this.percentage != null)) {
      this.invalidate(
        "subjectMarks",
        "Marks are not collected for below 9th."
      );
    }

    // Completed 10th and 12th require complete marks.
    if (
      (is10th || is12th) &&
      this.status === "completed"
    ) {
      if (!hasSubjectMarks) {
        this.invalidate(
          "subjectMarks",
          "Subject-wise marks are required for completed 10th and 12th records."
        );
      }

      if (!hasTotalMarksObtained || !hasMaximumTotalMarks) {
        this.invalidate(
          "totalMarksObtained",
          "Overall marks obtained and maximum marks are required for completed 10th and 12th records."
        );
      }
    }

    // 9th, 10th, 11th and 12th may have optional marks.
    // Whenever actual marks are entered, require complete marks details.
    if (
      (is9th || is10th || is11th || is12th) &&
      hasSchoolMarks &&
      (!hasSubjectMarks ||
        !hasTotalMarksObtained ||
        !hasMaximumTotalMarks)
    ) {
      this.invalidate(
        "subjectMarks",
        "When school marks are entered, provide complete subject-wise and overall marks."
      );
    }
  }

  // Overall marks must be entered as a pair.
  if (hasTotalMarksObtained !== hasMaximumTotalMarks) {
    this.invalidate(
      "maximumTotalMarks",
      "Enter both total marks obtained and maximum total marks."
    );
  }

  // Obtained marks cannot exceed maximum marks.
  if (
    hasTotalMarksObtained &&
    hasMaximumTotalMarks &&
    this.totalMarksObtained > this.maximumTotalMarks
  ) {
    this.invalidate(
      "totalMarksObtained",
      "Total marks obtained cannot exceed maximum total marks."
    );
  }

  // Subject-wise totals must match the overall totals.
  if (
    hasSubjectMarks &&
    hasTotalMarksObtained &&
    hasMaximumTotalMarks
  ) {
    const subjectMarksObtained = this.subjectMarks.reduce(
      (total, subject) => total + subject.marksObtained,
      0
    );

    const subjectMaximumMarks = this.subjectMarks.reduce(
      (total, subject) => total + subject.maximumMarks,
      0
    );

    // Small tolerance handles decimal floating-point differences.
    if (
      Math.abs(subjectMarksObtained - this.totalMarksObtained) > 0.001
    ) {
      this.invalidate(
        "totalMarksObtained",
        "Total marks obtained must match the sum of subject marks."
      );
    }

    if (
      Math.abs(subjectMaximumMarks - this.maximumTotalMarks) > 0.001
    ) {
      this.invalidate(
        "maximumTotalMarks",
        "Maximum total marks must match the sum of subject maximum marks."
      );
    }
  }


  // Current arrear validation.
  if (this.hasCurrentArrear && this.currentArrearCount < 1) {
    this.invalidate(
      "currentArrearCount",
      "Current arrear count must be at least 1 when current arrears exist."
    );
  }

  if (!this.hasCurrentArrear && this.currentArrearCount > 0) {
    this.invalidate(
      "hasCurrentArrear",
      "Set hasCurrentArrear to true when current arrear count is greater than 0."
    );
  }

  // Prevent duplicate period numbers within each education record.
  const validateUniquePeriods = (
    results,
    periodField,
    resultPath,
    periodLabel
  ) => {
    const seenPeriodNumbers = new Set();

    results.forEach((result, index) => {
      const periodNumber = result[periodField];

      if (seenPeriodNumbers.has(periodNumber)) {
        this.invalidate(
          `${resultPath}.${index}.${periodField}`,
          `${periodLabel} number must be unique within an education record.`
        );
      } else {
        seenPeriodNumbers.add(periodNumber);
      }
    });
  };

  validateUniquePeriods(
    semesterResults,
    "semesterNumber",
    "semesterResults",
    "Semester"
  );

  validateUniquePeriods(
    yearResults,
    "yearNumber",
    "yearResults",
    "Year"
  );

  validateUniquePeriods(
    professionalPhaseResults,
    "phaseNumber",
    "professionalPhaseResults",
    "Professional phase"
  );
});

const studentSchema = new mongoose.Schema(
  {
    studentId: {
      type: String,
      trim: true,
      immutable: true,
      match: /^ADM-\d{4}-[A-HJ-NP-Z2-9]{6}$/,
    },

    parentUser: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      immutable: true,
      index: true,
    },

    studentUser: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    parentRelationship: {
      type: String,
      enum: ["father", "mother", "guardian"],
    },

    studentMobile: {
      type: String,
      trim: true,
      immutable: true,
    },

    fullName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },

    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      maxlength: 254,
    },

    dateOfBirth: {
      type: Date,
      required: true,
      validate: {
        validator(value) {
          if (
            !(value instanceof Date) ||
            Number.isNaN(value.getTime())
          ) {
            return false;
          }

          const dobDate = new Intl.DateTimeFormat("en-CA", {
            timeZone: "Asia/Kolkata",
            year: "numeric",
            month: "2-digit",
            day: "2-digit",
          }).format(value);

          const today = new Intl.DateTimeFormat("en-CA", {
            timeZone: "Asia/Kolkata",
            year: "numeric",
            month: "2-digit",
            day: "2-digit",
          }).format(new Date());

          return dobDate < today;
        },
        message: "Date of birth must be a valid past date.",
      },
    },

    gender: {
      type: String,
      enum: ["male", "female", "other"],
    },

    religion: {
      type: String,
      trim: true,
      maxlength: 100,
    },

    caste: {
      type: String,
      trim: true,
      maxlength: 100,
    },

    community: {
      type: String,
      enum: ["OC", "BC", "MBC", "SC", "ST", "BCM", "SCA"],
    },

    motherTongue: {
      type: String,
      trim: true,
      maxlength: 100,
    },

    bloodGroup: {
      type: String,
      enum: [
        "A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-",
        "A1+", "A1-", "A2+", "A2-", "A1B+", "A1B-",
        "A2B+", "A2B-", "Bombay oh",
      ],
    },

    photo: {
      storageKey: {
        type: String,
        trim: true,
        maxlength: 500,
      },

      format: {
        type: String,
        enum: ["jpg", "jpeg", "png", "webp"],
      },
    },

    // Retained for compatibility with existing records.
    academic: {
      type: academicSchema,
      default: () => ({}),
    },

    // Single source of truth for new education data.
    educationHistory: {
      type: [educationRecordSchema],
      default: [],
    },

    status: {
      type: String,
      enum: ["active", "inactive"],
      default: "active",
    },
  },
  {
    timestamps: true,
    strict: "throw",
  }
);

// Generate permanent Student ID and prevent duplicate school classes.
studentSchema.pre("validate", function () {
  if (this.isNew) {
    if (!this.$locals.generatedStudentId) {
      this.$locals.generatedStudentId = generateStudentId();
    }

    this.studentId = this.$locals.generatedStudentId;
  }

  const seenSchoolClasses = new Set();
  const educationHistory = this.educationHistory || [];

  educationHistory.forEach((educationRecord, index) => {
    if (
      educationRecord.educationLevel === "school" &&
      educationRecord.schoolClass
    ) {
      if (seenSchoolClasses.has(educationRecord.schoolClass)) {
        this.invalidate(
          `educationHistory.${index}.schoolClass`,
          `${educationRecord.schoolClass} school record already exists. Update the existing record instead of creating a duplicate.`
        );
      } else {
        seenSchoolClasses.add(educationRecord.schoolClass);
      }
    }
  });
});

// Unique Student ID.
studentSchema.index(
  { studentId: 1 },
  {
    unique: true,
    partialFilterExpression: {
      studentId: { $type: "string" },
    },
  }
);

// Efficiently retrieve a parent's student profiles.
studentSchema.index({
  parentUser: 1,
  createdAt: -1,
});

// One student login cannot be linked to multiple profiles.
studentSchema.index(
  { studentUser: 1 },
  {
    unique: true,
    partialFilterExpression: {
      studentUser: { $type: "objectId" },
    },
  }
);

// Prevent duplicate student mobile numbers.
studentSchema.index(
  { studentMobile: 1 },
  {
    unique: true,
    partialFilterExpression: {
      studentMobile: { $type: "string" },
    },
  }
);

const Student = mongoose.model("Student", studentSchema);

export default Student;
