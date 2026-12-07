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

// Subject-wise marks for school education.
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
function createHigherEducationResultSchema(
  periodField,
  periodLabel
) {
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
    const hasMarksObtained =
      this.marksObtained != null;

    const hasMaximumMarks =
      this.maximumMarks != null;

    // Both marks fields must be entered together.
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

    // At least one result value is required.
    if (
      this.sgpa == null &&
      this.cgpa == null &&
      !hasMarksObtained &&
      !hasMaximumMarks
    ) {
      this.invalidate(
        "sgpa",
        `Enter SGPA, CGPA, or both marks to record a ${periodLabel} result.`
      );
    }

    // Validate against the institution's maximum grade point.
    if (
      this.maximumGradePoint != null &&
      this.maximumGradePoint >= 0.01
    ) {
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
const semesterResultSchema =
  createHigherEducationResultSchema(
    "semesterNumber",
    "semester"
  );

const yearResultSchema =
  createHigherEducationResultSchema(
    "yearNumber",
    "year"
  );

const professionalPhaseResultSchema =
  createHigherEducationResultSchema(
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
// Mongoose automatically creates an _id for each education record.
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

    // Overall school marks. Values are stored as entered.
    totalMarksObtained: {
      type: Number,
      min: 0,
    },

    maximumTotalMarks: {
      type: Number,
      min: 1,
    },

    // School percentage entered by the student.
    percentage: {
      type: Number,
      min: 0,
      max: 100,
    },

    // Overall CGPA, when applicable.
    cgpa: {
      type: Number,
      min: 0,
    },

    gradingScale: {
      type: Number,
      min: 0.01,
    },

    // Subject-wise marks for school education.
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

    // Student selects the result structure used by the institution.
    resultStructure: {
      type: String,
      enum: ["semester", "year", "professionalPhase"],
    },

    // Semester-wise higher-education results.
    semesterResults: {
      type: [semesterResultSchema],
      default: [],
    },

    // Year-wise higher-education results.
    yearResults: {
      type: [yearResultSchema],
      default: [],
    },

    // Professional-phase higher-education results.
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
  // If old data has semester results but no selected structure,
  // treat that existing record as semester-based.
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

    // Results must have a selected structure.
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
    this.totalMarksObtained !== undefined &&
    this.totalMarksObtained !== null;

  const hasMaximumTotalMarks =
    this.maximumTotalMarks !== undefined &&
    this.maximumTotalMarks !== null;

  const hasSubjectMarks =
    Array.isArray(this.subjectMarks) &&
    this.subjectMarks.length > 0;

  const hasSchoolMarks =
    hasSubjectMarks ||
    hasTotalMarksObtained ||
    hasMaximumTotalMarks ||
    this.percentage != null;

  if (isSchool) {
    const isBelow10th =
      ["below9th", "9th"].includes(this.schoolClass);

    const isAdmissionRelevantClass =
      ["10th", "11th", "12th"].includes(this.schoolClass);

    // Below 10th: school marks must not be collected.
    if (isBelow10th && hasSchoolMarks) {
      this.invalidate(
        "subjectMarks",
        "Marks are not collected for below 10th and 9th classes."
      );
    }

    // Completed 10th, 11th and 12th records require marks.
    if (
      isAdmissionRelevantClass &&
      this.status === "completed"
    ) {
      if (!hasSubjectMarks) {
        this.invalidate(
          "subjectMarks",
          "Subject-wise marks are required for completed school classes."
        );
      }

      if (!hasTotalMarksObtained || !hasMaximumTotalMarks) {
        this.invalidate(
          "totalMarksObtained",
          "Overall marks obtained and maximum marks are required for completed school classes."
        );
      }
    }

    // If marks are entered for a school record,
    // require complete subject-wise and overall marks.
    if (
      isAdmissionRelevantClass &&
      hasSchoolMarks &&
      (!hasSubjectMarks ||
        !hasTotalMarksObtained ||
        !hasMaximumTotalMarks)
    ) {
      this.invalidate(
        "subjectMarks",
        "Enter complete subject-wise and overall marks."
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
    // Permanent, backend-generated student identification number.
    studentId: {
      type: String,
      trim: true,
      immutable: true,
      match: /^ADM-\d{4}-[A-HJ-NP-Z2-9]{6}$/,
    },

    // Every student profile belongs to a parent account.
    parentUser: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      immutable: true,
      index: true,
    },

    // Null means the student does not yet have a separate login.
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
          return (
            value instanceof Date &&
            !Number.isNaN(value.getTime()) &&
            value < new Date()
          );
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

    // Flexible text: do not restrict caste names to a fixed list.
    caste: {
      type: String,
      trim: true,
      maxlength: 100,
    },

    // Existing broad community categories are preserved.
    community: {
      type: String,
      enum: ["OC", "BC", "MBC", "SC", "ST","BCM","SCA"],
    },

    motherTongue: {
      type: String,
      trim: true,
      maxlength: 100,
    },

    // All eight standard ABO/Rh blood groups.
    bloodGroup: {
      type: String,
      enum: ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-","A1+","A1-","A2+","A2-","A1B+","A1B-","A2B+","A2B-"],
    },

    // Student profile photo metadata.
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

    // Existing academic field retained for compatibility.
    academic: {
      type: academicSchema,
      default: () => ({}),
    },

    // Complete education history.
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

// Generate the ID once for a new document.
// Repeated validation restores the same generated ID.
// Also validate duplicate school classes.
studentSchema.pre("validate", function () {
  // Generate the permanent Student ID.
  if (this.isNew) {
    if (!this.$locals.generatedStudentId) {
      this.$locals.generatedStudentId = generateStudentId();
    }

    this.studentId = this.$locals.generatedStudentId;
  }

  // Prevent duplicate school-class records in education history.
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

// Ensure Student IDs are unique across all student profiles.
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

// Prevent one student login from being linked to multiple profiles.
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