
import { z } from "zod";

// Reusable optional text fields.
const optionalText = (maxLength, fieldName) =>
  z
    .string()
    .trim()
    .max(maxLength, `${fieldName} is too long.`)
    .optional();

// School subject marks.
const subjectMarkSchema = z.strictObject({
  subjectName: z
    .string()
    .trim()
    .min(1, "Subject name is required.")
    .max(100),

  marksObtained: z.coerce.number().min(0),

  maximumMarks: z.coerce.number().min(1),
}).superRefine((data, ctx) => {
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
  hasArrear: z.boolean().optional(),
  arrearCount: z.coerce.number().int().min(0).optional(),
};

// Common validation for higher-education results.
function validateHigherEducationResult(data, ctx) {
  const hasMarksObtained = data.marksObtained !== undefined;
  const hasMaximumMarks = data.maximumMarks !== undefined;

  if (hasMarksObtained !== hasMaximumMarks) {
    ctx.addIssue({
      code: "custom",
      path: ["maximumMarks"],
      message: "Enter both marks obtained and maximum marks.",
    });
  }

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

  if (
    data.sgpa === undefined &&
    data.cgpa === undefined &&
    !hasMarksObtained
  ) {
    ctx.addIssue({
      code: "custom",
      path: ["sgpa"],
      message: "Enter SGPA, CGPA, or both marks.",
    });
  }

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

// Professional phase result.
const professionalPhaseResultSchema = z
  .strictObject({
    phaseNumber: z.coerce.number().int().min(1),
    phaseName: optionalText(100, "Phase name"),
    ...higherEducationResultFields,
  })
  .superRefine(validateHigherEducationResult);

// Complete qualification data for adding a qualification.
export const addEducationSchema = z.strictObject({
  educationLevel: z.enum(["school", "diploma", "iti", "ug", "pg"]),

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

// Partial update: only supplied fields will be changed.
export const updateEducationSchema = addEducationSchema.partial();
