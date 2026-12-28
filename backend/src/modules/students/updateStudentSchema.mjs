
import { z } from "zod";

// Validate that the date is a real calendar date in the past.

function isValidPastDate(value) {
  if (
    typeof value !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(value)
  ) {
    return false;
  }

  const date = new Date(`${value}T00:00:00.000Z`);

  if (
    Number.isNaN(date.getTime()) ||
    date.toISOString().slice(0, 10) !== value
  ) {
    return false;
  }

  const today = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());

  return value < today;
}

// Academic fields can be updated independently.

const academicUpdateSchema = z
  .strictObject({
    currentEducationLevel: z
      .enum(["9th", "10th", "11th", "12th", "diploma", "iti"])
      .optional(),

    board: z
      .enum(["state_board", "cbse", "icse", "other"])
      .optional(),

    streamOrGroup: z
      .string()
      .trim()
      .max(100)
      .optional(),

    marksDetails: z
      .array(
        z
          .strictObject({
            subjectName: z
              .string()
              .trim()
              .min(1, "Subject name is required.")
              .max(100),

            marksObtained: z
              .number()
              .min(0, "Marks obtained cannot be negative."),

            maximumMarks: z
              .number()
              .min(1, "Maximum marks must be at least 1."),

            percentage: z
              .number()
              .min(0)
              .max(100)
              .optional(),
          })
          .refine(
            (data) => data.marksObtained <= data.maximumMarks,
            {
              message: "Marks obtained cannot exceed maximum marks.",
              path: ["marksObtained"],
            }
          )
      )
      .optional(),

    higherEducationPath: z
      .enum(["polytechnic", "iti"])
      .optional(),

    courseName: z
      .string()
      .trim()
      .max(150)
      .optional(),

    courseDuration: z
      .string()
      .trim()
      .max(50)
      .optional(),

    semesterMarks: z
      .array(
        z
          .strictObject({
            semester: z
              .number()
              .int()
              .min(1),

            subjectName: z
              .string()
              .trim()
              .min(1, "Subject name is required.")
              .max(100),

            marksObtained: z
              .number()
              .min(0),

            maximumMarks: z
              .number()
              .min(1),

            percentage: z
              .number()
              .min(0)
              .max(100)
              .optional(),
          })
          .refine(
            (data) => data.marksObtained <= data.maximumMarks,
            {
              message: "Marks obtained cannot exceed maximum marks.",
              path: ["marksObtained"],
            }
          )
      )
      .optional(),
  })
  .refine(
    (data) => Object.keys(data).length > 0,
    {
      message: "Provide at least one academic field to update.",
    }
  );

// Student profile partial update validation.
export const updateStudentSchema = z
  .strictObject({
    parentRelationship: z
      .enum(["father", "mother", "guardian"])
      .optional(),

    fullName: z
      .string()
      .trim()
      .min(1, "Student name cannot be empty.")
      .max(100, "Student name is too long.")
      .optional(),

    email: z
      .string()
      .trim()
      .email("Enter a valid email address.")
      .max(254, "Email address is too long.")
      .transform((value) => value.toLowerCase())
      .optional(),

    dateOfBirth: z
      .string()
      .refine(isValidPastDate, {
        message: "Enter a valid past date of birth in YYYY-MM-DD format.",
      })
      .optional(),

    gender: z
      .enum(["male", "female", "other"])
      .optional(),

    religion: z
      .string()
      .trim()
      .max(100)
      .optional(),

    caste: z
      .string()
      .trim()
      .max(100)
      .optional(),

    community: z
      .enum(["OC", "BC", "MBC", "SC", "ST"])
      .optional(),

    motherTongue: z
      .string()
      .trim()
      .max(100)
      .optional(),

    bloodGroup: z
      .enum(["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-",
        "A1+", "A1-", "A2+", "A2-", "A1B+", "A1B-",
        "A2B+", "A2B-", "Bombay oh"])
      .optional(),

    academic: academicUpdateSchema.optional(),
  })
  .refine(
    (data) => Object.keys(data).length > 0,
    {
      message: "Provide at least one field to update.",
    }
  );
