
import { z } from "zod";

// Reusable optional text fields.
const optionalText = (maxLength, fieldName) =>
  z
    .string()
    .trim()
    .max(maxLength, `${fieldName} is too long.`)
    .optional();

// Reusable subject-wise marks schema.
const subjectMarkSchema = z
  .strictObject({
    subjectName: z
      .string()
      .trim()
      .min(1, "Subject name is required.")
      .max(100),

    marksObtained: z.coerce.number().min(0),

    maximumMarks: z.coerce.number().min(1),
  })
  .superRefine((data, ctx) => {
    if (data.marksObtained > data.maximumMarks) {
      ctx.addIssue({
        code: "custom",
        path: ["marksObtained"],
        message: "Marks obtained cannot exceed maximum marks.",
      });
    }
  });

// Shared higher-education result fields.
const higherEducationResultFields = {
  sgpa: z.coerce.number().min(0).optional(),

  cgpa: z.coerce.number().min(0).optional(),

  maximumGradePoint: z.coerce.number().min(0.01).optional(),

  gradingScale: z.coerce.number().min(0.01).optional(),

  marksObtained: z.coerce.number().min(0).optional(),

  maximumMarks: z.coerce.number().min(1).optional(),

  percentage: z.coerce.number().min(0).max(100).optional(),

  subjectMarks: z.array(subjectMarkSchema).optional(),

  hasArrear: z.boolean().optional(),

  arrearCount: z.coerce.number().int().min(0).optional(),
};

// Common validation for higher-education results.
function validateHigherEducationResult(data, ctx) {
  const hasMarksObtained = data.marksObtained !== undefined;
  const hasMaximumMarks = data.maximumMarks !== undefined;

  // Overall marks must be entered as a pair.
  if (hasMarksObtained !== hasMaximumMarks) {
    ctx.addIssue({
      code: "custom",
      path: ["maximumMarks"],
      message: "Enter both marks obtained and maximum marks.",
    });
  }

  // Obtained marks cannot exceed maximum marks.
  if (
    hasMarksObtained &&
    hasMaximumMarks &&
    data.marksObtained > data.maximumMarks
  ) {
    ctx.addIssue({
      code: "custom",
      path: ["marksObtained"],
      message: "Marks obtained cannot exceed maximum marks.",
    });
  }

  const hasSubjectMarks =
    Array.isArray(data.subjectMarks) &&
    data.subjectMarks.length > 0;

  // At least one result value is required.
  if (
    data.sgpa === undefined &&
    data.cgpa === undefined &&
    !hasMarksObtained &&
    !hasMaximumMarks &&
    data.percentage === undefined &&
    !hasSubjectMarks
  ) {
    ctx.addIssue({
      code: "custom",
      path: ["sgpa"],
      message:
        "Enter SGPA, CGPA, overall marks, percentage, or subject-wise marks.",
    });
  }

  // Validate against the institution's maximum grade point.
  if (
    data.maximumGradePoint !== undefined &&
    data.sgpa !== undefined &&
    data.sgpa > data.maximumGradePoint
  ) {
    ctx.addIssue({
      code: "custom",
      path: ["sgpa"],
      message: "SGPA cannot exceed the maximum grade point.",
    });
  }

  if (
    data.maximumGradePoint !== undefined &&
    data.cgpa !== undefined &&
    data.cgpa > data.maximumGradePoint
  ) {
    ctx.addIssue({
      code: "custom",
      path: ["cgpa"],
      message: "CGPA cannot exceed the maximum grade point.",
    });
  }

  // Historical arrear validation.
  if (
    data.hasArrear === true &&
    (data.arrearCount === undefined || data.arrearCount < 1)
  ) {
    ctx.addIssue({
      code: "custom",
      path: ["arrearCount"],
      message: "Arrear count must be at least 1 when arrears exist.",
    });
  }

  if (
    data.hasArrear === false &&
    data.arrearCount !== undefined &&
    data.arrearCount > 0
  ) {
    ctx.addIssue({
      code: "custom",
      path: ["hasArrear"],
      message: "Set hasArrear to true when arrear count is greater than 0.",
    });
  }
}

// Check that period numbers are unique within a result array.
function validateUniquePeriods(data, ctx, field, label) {
  if (!Array.isArray(data)) {
    return;
  }

  const seen = new Set();

  data.forEach((result, index) => {
    const periodNumber = result[field];

    if (seen.has(periodNumber)) {
      ctx.addIssue({
        code: "custom",
        path: [index, field],
        message: `${label} number must be unique within an education record.`,
      });
    } else {
      seen.add(periodNumber);
    }
  });
}

// Semester result.
const semesterResultSchema = z
  .strictObject({
    semesterNumber: z.coerce.number().int().min(1),
    ...higherEducationResultFields,
  })
  .superRefine(validateHigherEducationResult);

// Year result.
const yearResultSchema = z
  .strictObject({
    yearNumber: z.coerce.number().int().min(1),
    ...higherEducationResultFields,
  })
  .superRefine(validateHigherEducationResult);

// Professional-phase result.
const professionalPhaseResultSchema = z
  .strictObject({
    phaseNumber: z.coerce.number().int().min(1),

    phaseName: optionalText(100, "Phase name"),

    ...higherEducationResultFields,
  })
  .superRefine(validateHigherEducationResult);

// Base qualification schema.
// Cross-field validation is applied separately for adding a record.
// PATCH uses the partial version and Mongoose validates the merged record.
const educationFieldsSchema = z.strictObject({
  educationLevel: z.enum([
    "school",
    "diploma",
    "iti",
    "ug",
    "pg",
  ]),

  schoolClass: z
    .enum(["below9th", "9th", "10th", "11th", "12th"])
    .optional(),

  status: z.enum([
    "completed",
    "currentlyStudying",
    "discontinued",
  ]),

  qualificationName: optionalText(150, "Qualification name"),

  courseName: optionalText(150, "Course name"),

  streamOrGroup: optionalText(100, "Stream or group"),

  boardOrUniversity: optionalText(200, "Board or university"),

  institutionName: optionalText(200, "Institution name"),

  startYear: z.coerce.number().int().min(1900).max(2100).optional(),

  completionYear: z.coerce.number().int().min(1900).max(2100).optional(),

  totalMarksObtained: z.coerce.number().min(0).optional(),

  maximumTotalMarks: z.coerce.number().min(1).optional(),

  percentage: z.coerce.number().min(0).max(100).optional(),

  cgpa: z.coerce.number().min(0).optional(),

  gradingScale: z.coerce.number().min(0.01).optional(),

  subjectMarks: z.array(subjectMarkSchema).optional(),

  hasCurrentArrear: z.boolean().optional(),

  currentArrearCount: z.coerce.number().int().min(0).optional(),

  resultStructure: z
    .enum(["semester", "year", "professionalPhase"])
    .optional(),

  semesterResults: z.array(semesterResultSchema).optional(),

  yearResults: z.array(yearResultSchema).optional(),

  professionalPhaseResults: z
    .array(professionalPhaseResultSchema)
    .optional(),
});

// Complete validation for adding a qualification.
export const addEducationSchema = educationFieldsSchema.superRefine(
  (data, ctx) => {
    const isSchool = data.educationLevel === "school";

    const hasSemesterResults =
      (data.semesterResults?.length ?? 0) > 0;

    const hasYearResults =
      (data.yearResults?.length ?? 0) > 0;

    const hasProfessionalPhaseResults =
      (data.professionalPhaseResults?.length ?? 0) > 0;

    // School class is required for school records.
    if (isSchool && !data.schoolClass) {
      ctx.addIssue({
        code: "custom",
        path: ["schoolClass"],
        message: "School class is required for school education.",
      });
    }

    // Higher education must not have a school class.
    if (!isSchool && data.schoolClass !== undefined) {
      ctx.addIssue({
        code: "custom",
        path: ["schoolClass"],
        message: "School class is only allowed for school education.",
      });
    }

    // School records cannot contain higher-education result structures.
    if (isSchool) {
      if (data.resultStructure !== undefined) {
        ctx.addIssue({
          code: "custom",
          path: ["resultStructure"],
          message:
            "Result structure is only allowed for higher education.",
        });
      }

      if (
        hasSemesterResults ||
        hasYearResults ||
        hasProfessionalPhaseResults
      ) {
        ctx.addIssue({
          code: "custom",
          path: ["semesterResults"],
          message:
            "Higher-education results are not allowed in school records.",
        });
      }
    }

    // Validate selected higher-education result structure.
    if (!isSchool) {
      const hasAnyResults =
        hasSemesterResults ||
        hasYearResults ||
        hasProfessionalPhaseResults;

      if (hasAnyResults && !data.resultStructure) {
        ctx.addIssue({
          code: "custom",
          path: ["resultStructure"],
          message:
            "Select a result structure before entering higher-education results.",
        });
      }

      if (
        data.resultStructure === "semester" &&
        (hasYearResults || hasProfessionalPhaseResults)
      ) {
        ctx.addIssue({
          code: "custom",
          path: ["resultStructure"],
          message:
            "Only semester results are allowed when result structure is semester.",
        });
      }

      if (
        data.resultStructure === "year" &&
        (hasSemesterResults || hasProfessionalPhaseResults)
      ) {
        ctx.addIssue({
          code: "custom",
          path: ["resultStructure"],
          message:
            "Only year results are allowed when result structure is year.",
        });
      }

      if (
        data.resultStructure === "professionalPhase" &&
        (hasSemesterResults || hasYearResults)
      ) {
        ctx.addIssue({
          code: "custom",
          path: ["resultStructure"],
          message:
            "Only professional-phase results are allowed when result structure is professionalPhase.",
        });
      }
    }

    // Validate school marks.
    if (isSchool) {
      const isBelow9th = data.schoolClass === "below9th";
      const is9th = data.schoolClass === "9th";
      const is10th = data.schoolClass === "10th";
      const is11th = data.schoolClass === "11th";
      const is12th = data.schoolClass === "12th";

      const hasSubjectMarks =
        Array.isArray(data.subjectMarks) &&
        data.subjectMarks.length > 0;

      const hasTotalMarksObtained =
        data.totalMarksObtained !== undefined;

      const hasMaximumTotalMarks =
        data.maximumTotalMarks !== undefined;

      const hasActualMarks =
        hasSubjectMarks ||
        hasTotalMarksObtained ||
        hasMaximumTotalMarks;

      // Below 9th does not collect marks or percentage.
      if (
        isBelow9th &&
        (hasActualMarks || data.percentage !== undefined)
      ) {
        ctx.addIssue({
          code: "custom",
          path: ["subjectMarks"],
          message: "Marks are not collected for below 9th.",
        });
      }

      // Completed 10th and 12th require complete marks.
      if (
        (is10th || is12th) &&
        data.status === "completed"
      ) {
        if (!hasSubjectMarks) {
          ctx.addIssue({
            code: "custom",
            path: ["subjectMarks"],
            message:
              "Subject-wise marks are required for completed 10th and 12th records.",
          });
        }

        if (!hasTotalMarksObtained || !hasMaximumTotalMarks) {
          ctx.addIssue({
            code: "custom",
            path: ["totalMarksObtained"],
            message:
              "Overall marks obtained and maximum marks are required for completed 10th and 12th records.",
          });
        }
      }

      // Marks are optional for 9th and 11th.
      // If actual marks are entered, require complete details.
      if (
        (is9th || is10th || is11th || is12th) &&
        hasActualMarks &&
        (!hasSubjectMarks ||
          !hasTotalMarksObtained ||
          !hasMaximumTotalMarks)
      ) {
        ctx.addIssue({
          code: "custom",
          path: ["subjectMarks"],
          message:
            "When school marks are entered, provide complete subject-wise and overall marks.",
        });
      }
    }

    // Overall marks must be entered as a pair.
    const hasTotalMarksObtained =
      data.totalMarksObtained !== undefined;

    const hasMaximumTotalMarks =
      data.maximumTotalMarks !== undefined;

    if (hasTotalMarksObtained !== hasMaximumTotalMarks) {
      ctx.addIssue({
        code: "custom",
        path: ["maximumTotalMarks"],
        message:
          "Enter both total marks obtained and maximum total marks.",
      });
    }

    // Overall obtained marks cannot exceed maximum marks.
    if (
      hasTotalMarksObtained &&
      hasMaximumTotalMarks &&
      data.totalMarksObtained > data.maximumTotalMarks
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["totalMarksObtained"],
        message:
          "Total marks obtained cannot exceed maximum total marks.",
      });
    }
    // Subject-wise totals must match the overall totals.
if (
  Array.isArray(data.subjectMarks) &&
  data.subjectMarks.length > 0 &&
  hasTotalMarksObtained &&
  hasMaximumTotalMarks
) {
  const subjectMarksObtained = data.subjectMarks.reduce(
    (total, subject) => total + subject.marksObtained,
    0
  );

  const subjectMaximumMarks = data.subjectMarks.reduce(
    (total, subject) => total + subject.maximumMarks,
    0
  );

  if (subjectMarksObtained !== data.totalMarksObtained) {
    ctx.addIssue({
      code: "custom",
      path: ["totalMarksObtained"],
      message:
        "Total marks obtained must match the sum of subject marks.",
    });
  }

  if (subjectMaximumMarks !== data.maximumTotalMarks) {
    ctx.addIssue({
      code: "custom",
      path: ["maximumTotalMarks"],
      message:
        "Maximum total marks must match the sum of subject maximum marks.",
    });
  }
}

    // Current arrear validation.
    if (
      data.hasCurrentArrear === true &&
      (data.currentArrearCount === undefined ||
        data.currentArrearCount < 1)
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["currentArrearCount"],
        message:
          "Current arrear count must be at least 1 when current arrears exist.",
      });
    }

    if (
      data.hasCurrentArrear === false &&
      data.currentArrearCount !== undefined &&
      data.currentArrearCount > 0
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["hasCurrentArrear"],
        message:
          "Set hasCurrentArrear to true when current arrear count is greater than 0.",
      });
    }

    // Prevent duplicate periods within the same qualification.
    validateUniquePeriods(
      data.semesterResults,
      ctx,
      "semesterNumber",
      "Semester"
    );

    validateUniquePeriods(
      data.yearResults,
      ctx,
      "yearNumber",
      "Year"
    );

    validateUniquePeriods(
      data.professionalPhaseResults,
      ctx,
      "phaseNumber",
      "Professional phase"
    );
  }
);

// Partial update: only supplied fields are validated here.
// Mongoose validates the complete merged education record on save.
export const updateEducationSchema =
  educationFieldsSchema.partial();
