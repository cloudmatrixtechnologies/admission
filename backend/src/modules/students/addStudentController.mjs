import mongoose from "mongoose";

import User from "../users/userModel.mjs";
import Student from "./studentModel.mjs";
import Family from "../family/familyModel.mjs";
import Lead from "../leads/leadModel.mjs";


import { addStudentSchema } from "./addStudentSchema.mjs";
import { consumeVerificationGrant } from "../auth/verificationGrantService.mjs";
import { normalizeMobile } from "../../utils/normalizeMobile.mjs";

export async function addStudentController(req, res, next) {
  let session;

  try {
    // 1. Only an authenticated parent can add a student.
    const parentUserId = req.user?.id;

    if (!parentUserId || req.user?.role !== "parent") {
      return res.status(403).json({
        success: false,
        message: "Only parent accounts can add student profiles.",
      });
    }

    if (!mongoose.isValidObjectId(parentUserId)) {
      return res.status(401).json({
        success: false,
        message: "Invalid authenticated user.",
      });
    }

    // 2. Validate the submitted student details.
    const parsed = addStudentSchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid student details.",
        errors: parsed.error.issues.map((issue) => ({
          field: issue.path.join("."),
          message: issue.message,
        })),
      });
    }

    const data = parsed.data;

    // 3. Normalize the student mobile number only when provided.
    let studentMobile = null;

    if (data.mobileNumber) {
      try {
        studentMobile = normalizeMobile(
          data.mobileNumber,
          data.mobileCountry
        );
      } catch {
        return res.status(400).json({
          success: false,
          message: "Invalid student mobile number or country selection.",
        });
      }
    }

    const studentDob = new Date(
      `${data.dateOfBirth}T00:00:00.000Z`
    );

    // 4. Start the MongoDB transaction.
    session = await mongoose.startSession();

    let responseData;

    try {
      await session.withTransaction(async () => {
        // 5. Retrieve the parent's registered mobile number.
        const parentUser = await User.findById(parentUserId)
          .select("mobileNumber")
          .session(session)
          .lean();

        if (!parentUser) {
          throw new Error("PARENT_ACCOUNT_NOT_FOUND");
        }

        if (
          typeof parentUser.mobileNumber !== "string" ||
          !parentUser.mobileNumber.trim()
        ) {
          throw new Error("PARENT_MOBILE_NUMBER_NOT_FOUND");
        }

        // 6. Verify the student mobile only when provided.
        if (studentMobile) {
          await consumeVerificationGrant({
            mobile: studentMobile,
            purpose: "registration",
            token: data.mobileVerificationToken,
            session,
          });

          // Do not silently link an existing account.
          const existingUser = await User.findOne({
            mobileNumber: studentMobile,
          })
            .select("_id")
            .session(session)
            .lean();

          if (existingUser) {
            throw new Error("STUDENT_MOBILE_ALREADY_EXISTS");
          }

          // Also prevent duplicate student profiles.
          const existingStudent = await Student.findOne({
            studentMobile,
          })
            .select("_id")
            .session(session)
            .lean();

          if (existingStudent) {
            throw new Error("STUDENT_PROFILE_ALREADY_EXISTS");
          }
        }

        // 7. Prevent new Family records while this Parent still has
        // legacy Student-owned Family records awaiting migration.
        const existingStudents = await Student.find({
          parentUser: parentUserId,
        })
          .select("_id")
          .session(session)
          .lean();

        const existingStudentIds = existingStudents.map(
          (student) => student._id
        );

        if (existingStudentIds.length > 0) {
          // Use the raw collection because "student" is intentionally
          // no longer part of the new Family model schema.
          const legacyFamily = await Family.collection.findOne(
            {
              student: { $in: existingStudentIds },
            },
            { session }
          );

          if (legacyFamily) {
            throw new Error("FAMILY_MIGRATION_REQUIRED");
          }
        }

        // 8. Create the independent Student profile.
        const studentProfile = new Student({
          parentUser: parentUserId,
          studentUser: null,
          parentRelationship: data.parentRelationship,
          studentMobile: studentMobile || undefined,

          fullName: data.fullName,
          email: data.email,
          dateOfBirth: studentDob,
          gender: data.gender,
          religion: data.religion,
          caste: data.caste,
          community: data.community,
          motherTongue: data.motherTongue,
          bloodGroup: data.bloodGroup,
        });

        await studentProfile.save({ session });

        // Create Registration Lead automatically.
await Lead.create(
  [
    {
      student: studentProfile._id,
      interestedColleges: [],
      interestedCourses: [],
      source: "registration",
      status: "new",
      callStatus: "not_called",
      createdBy: parentUserId,
      isActive: true,
      history: [
        {
          action: "Registration lead created",
          previousStatus: "",
          newStatus: "new",
          remarks: "Automatically created during student registration.",
          performedBy: parentUserId,
          performedByType: "system",
        },
      ],
    },
  ],
  { session }
);

        // 9. Create or update the single Parent-owned Family record.
        // Only update the mobile field for this Student's relationship.
        // Existing family details are preserved.
        const mobileField =
          `${data.parentRelationship}.mobileNumber`;

        await Family.findOneAndUpdate(
          {
            parentUser: parentUserId,
          },
          {
            $set: {
              [mobileField]: parentUser.mobileNumber,
            },
            $setOnInsert: {
              parentUser: parentUserId,
            },
          },
          {
            session,
            upsert: true,
            returnDocument: "after",
            runValidators: true,
            setDefaultsOnInsert: true,
          }
        );

        // 10. Prepare the response.
        responseData = {
          success: true,
          message: "Student profile added successfully.",
          student: {
            id: studentProfile._id.toString(),
            studentId: studentProfile.studentId,
            fullName: studentProfile.fullName,
            parentRelationship: studentProfile.parentRelationship,
            email: studentProfile.email,
            dateOfBirth: studentProfile.dateOfBirth,
            studentMobile: studentProfile.studentMobile ?? null,
            studentUser: studentProfile.studentUser ?? null,
            status: studentProfile.status,
            createdAt: studentProfile.createdAt,
          },
        };
      });
    } finally {
      await session.endSession();
      session = null;
    }

    return res.status(201).json(responseData);
  } catch (error) {
    if (error.message === "PARENT_ACCOUNT_NOT_FOUND") {
      return res.status(401).json({
        success: false,
        message: "Parent account not found.",
      });
    }

    if (error.message === "PARENT_MOBILE_NUMBER_NOT_FOUND") {
      return res.status(409).json({
        success: false,
        message: "Parent mobile number is unavailable.",
      });
    }

    if (error.message === "FAMILY_MIGRATION_REQUIRED") {
      return res.status(409).json({
        success: false,
        message:
          "Existing family records must be migrated before adding another student profile.",
      });
    }

    if (
      error.message === "STUDENT_MOBILE_ALREADY_EXISTS" ||
      error.message === "STUDENT_PROFILE_ALREADY_EXISTS"
    ) {
      return res.status(409).json({
        success: false,
        message:
          "This mobile number is already associated with an existing account or student profile.",
      });
    }

    if (
      error.message === "VERIFICATION_GRANT_INVALID_OR_EXPIRED"
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Student mobile verification has expired or is invalid. Please verify again.",
      });
    }

    // After (accurate)
    if (error.code === 11000) {
      const duplicateField =
        Object.keys(error.keyPattern || error.keyValue || {})[0] || "field";

      return res.status(409).json({
        success: false,
        message:
          duplicateField === "studentMobile" || duplicateField === "mobileNumber"
            ? "This mobile number is already associated with an existing account or student profile."
            : duplicateField === "email"
              ? "This email address is already associated with another student profile."
              : `Duplicate value for ${duplicateField}. Please use a different value.`,
      });
    }

    return next(error);
  } finally {
    if (session) {
      await session.endSession();
    }
  }
}