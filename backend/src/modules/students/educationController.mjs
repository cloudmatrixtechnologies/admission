
import mongoose from "mongoose";

import {
  addEducationSchema,
  updateEducationSchema,
} from "./educationSchema.mjs";

// Handle Mongoose validation errors.
function handleEducationError(error, res, next) {
  if (error instanceof mongoose.Error.ValidationError) {
    return res.status(400).json({
      success: false,
      message: "Invalid education details.",
      errors: Object.entries(error.errors).map(
        ([field, validationError]) => ({
          field,
          message: validationError.message,
        })
      ),
    });
  }

  return next(error);
}

// Add one education qualification.
export async function addEducationController(req, res, next) {
  try {
    const studentProfile = req.studentProfile;

    if (!studentProfile) {
      return res.status(404).json({
        success: false,
        message: "Student profile not found.",
      });
    }

    // Validate the submitted qualification.
    const parsed = addEducationSchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid education details.",
        errors: parsed.error.issues.map((issue) => ({
          field: issue.path.join("."),
          message: issue.message,
        })),
      });
    }

    // Add only one qualification to the existing array.
    studentProfile.educationHistory.push(parsed.data);

    // Mongoose runs the education and student validations here.
    await studentProfile.save();

    const addedEducation =
      studentProfile.educationHistory[
        studentProfile.educationHistory.length - 1
      ];

    return res.status(201).json({
      success: true,
      message: "Education qualification added successfully.",
      education: addedEducation,
    });
  } catch (error) {
    return handleEducationError(error, res, next);
  }
}

// Update one education qualification.
export async function updateEducationController(req, res, next) {
  try {
    const studentProfile = req.studentProfile;
    const educationId = req.params.educationId;

    if (!studentProfile) {
      return res.status(404).json({
        success: false,
        message: "Student profile not found.",
      });
    }

    // Validate the education subdocument ID.
    if (!mongoose.isObjectIdOrHexString(educationId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid education qualification ID.",
      });
    }

    // Validate only the fields submitted for updating.
    const parsed = updateEducationSchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid education update details.",
        errors: parsed.error.issues.map((issue) => ({
          field: issue.path.join("."),
          message: issue.message,
        })),
      });
    }

    const data = parsed.data;

    // Do not allow an empty update request.
    if (Object.keys(data).length === 0) {
      return res.status(400).json({
        success: false,
        message: "Provide at least one field to update.",
      });
    }

    // Find only the requested qualification.
    const educationRecord =
      studentProfile.educationHistory.id(educationId);

    if (!educationRecord) {
      return res.status(404).json({
        success: false,
        message: "Education qualification not found.",
      });
    }

    // Update only the fields included in the request.
    // Omitted fields remain unchanged.
    for (const [field, value] of Object.entries(data)) {
      educationRecord.set(field, value);
    }

    // Run complete Mongoose validation before saving.
    await studentProfile.save();

    return res.status(200).json({
      success: true,
      message: "Education qualification updated successfully.",
      education: educationRecord,
    });
  } catch (error) {
    return handleEducationError(error, res, next);
  }
}

// Delete one education qualification.
export async function deleteEducationController(req, res, next) {
  try {
    const studentProfile = req.studentProfile;
    const educationId = req.params.educationId;

    if (!studentProfile) {
      return res.status(404).json({
        success: false,
        message: "Student profile not found.",
      });
    }

    // Validate the education subdocument ID.
    if (!mongoose.isObjectIdOrHexString(educationId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid education qualification ID.",
      });
    }

    // Find only the requested qualification.
    const educationRecord =
      studentProfile.educationHistory.id(educationId);

    if (!educationRecord) {
      return res.status(404).json({
        success: false,
        message: "Education qualification not found.",
      });
    }

    // Remove only this qualification.
    educationRecord.deleteOne();

    await studentProfile.save();

    return res.status(200).json({
      success: true,
      message: "Education qualification deleted successfully.",
    });
  } catch (error) {
    return handleEducationError(error, res, next);
  }
}

// --------------------------------------------------
// ADDED: VIEW STUDENT MARKS CONTROLLER
// --------------------------------------------------

export async function getStudentMarksController(req, res, next) {
  try {
    const student = req.studentProfile;

    if (!student) {
      return res.status(404).json({
        success: false,
        message: "Student profile not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Student marks retrieved successfully.",

      student: {
        studentId: student.studentId,
        fullName: student.fullName,

        academic: {
          currentEducationLevel:
            student.academic?.currentEducationLevel,

          board: student.academic?.board,

          streamOrGroup:
            student.academic?.streamOrGroup,

          marksDetails:
            student.academic?.marksDetails || [],

          higherEducationPath:
            student.academic?.higherEducationPath,

          courseName:
            student.academic?.courseName,

          courseDuration:
            student.academic?.courseDuration,

          semesterMarks:
            student.academic?.semesterMarks || [],
        },

        educationHistory: (
          student.educationHistory || []
        ).map((education) => ({
          educationLevel: education.educationLevel,
          schoolClass: education.schoolClass,
          qualificationName: education.qualificationName,
          courseName: education.courseName,
          status: education.status,

          totalMarksObtained:
            education.totalMarksObtained,

          maximumTotalMarks:
            education.maximumTotalMarks,

          percentage: education.percentage,
          cgpa: education.cgpa,

          subjectMarks:
            education.subjectMarks || [],

          resultStructure: education.resultStructure,

          semesterResults:
            education.semesterResults || [],

          yearResults:
            education.yearResults || [],

          professionalPhaseResults:
            education.professionalPhaseResults || [],

          hasCurrentArrear:
            education.hasCurrentArrear,

          currentArrearCount:
            education.currentArrearCount,
        })),
      },
    });
  } catch (error) {
    return next(error);
  }
}
