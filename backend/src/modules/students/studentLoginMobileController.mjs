import mongoose from "mongoose";
import bcrypt from "bcryptjs";

import User from "../users/userModel.mjs";
import Student from "./studentModel.mjs";

import {
  createOtp,
  verifyOtp,
  discardUndeliveredOtp,
} from "../auth/otpService.mjs";

import { sendOtpSms } from "../auth/smsService.mjs";

import {
  requestStudentMobileOtpSchema,
  verifyStudentMobileOtpSchema,
  confirmStudentLoginSetupSchema,
} from "./studentLoginMobileSchema.mjs";

import { normalizeMobile } from "../../utils/normalizeMobile.mjs";

import { consumeVerificationGrant } from "../auth/verificationGrantService.mjs";
import { revokeAllUserSessions } from "../auth/sessionService.mjs";

const INVALID_MOBILE_MESSAGE =
  "Invalid mobile number or country selection.";

const INVALID_OTP_MESSAGE =
  "The OTP is invalid or has expired.";

const INVALID_GRANT_MESSAGE =
  "Mobile verification has expired. Please verify again.";

function sendError(res, status, message) {
  return res.status(status).json({
    success: false,
    message,
  });
}

function normalizeStudentMobile(data) {
  return normalizeMobile(
    data.mobileNumber,
    data.mobileCountry?.toUpperCase()
  );
}

async function checkMobileAvailability({
  mobile,
  student,
  studentUserId = null,
  session = null,
}) {
  let userQuery = User.findOne({
    mobileNumber: mobile,
  });

  if (studentUserId) {
    userQuery = User.findOne({
      mobileNumber: mobile,
      _id: { $ne: studentUserId },
    });
  }

  let studentQuery = Student.findOne({
    studentMobile: mobile,
    _id: { $ne: student._id },
  });

  if (session) {
    userQuery = userQuery.session(session);
    studentQuery = studentQuery.session(session);
  }

  const [existingUser, existingStudent] = await Promise.all([
    userQuery.select("_id"),
    studentQuery.select("_id"),
  ]);

  return {
    available: !existingUser && !existingStudent,
  };
}

// 1. Request an OTP for the Student login mobile.
export async function requestStudentMobileOtp(req, res, next) {
  try {
    const parsed = requestStudentMobileOtpSchema.safeParse(req.body);

    if (!parsed.success) {
      return sendError(res, 400, "Invalid mobile details.");
    }

    const mobile = normalizeStudentMobile(parsed.data);

    if (!mobile) {
      return sendError(res, 400, INVALID_MOBILE_MESSAGE);
    }

    const student = req.studentProfile;

    if (!student || student.parentUser?.toString() !== req.user.id) {
      return sendError(res, 404, "Student profile not found.");
    }

    let studentUserId = student.studentUser || null;

    if (studentUserId) {
      const linkedStudentUser = await User.findOne({
        _id: studentUserId,
        role: "student",
        status: "active",
      }).select("_id mobileNumber");

      if (!linkedStudentUser) {
        return sendError(
          res,
          409,
          "The linked Student login account is unavailable."
        );
      }

      if (linkedStudentUser.mobileNumber === mobile) {
        return sendError(
          res,
          409,
          "This mobile number is already the Student login mobile."
        );
      }
    }

    const availability = await checkMobileAvailability({
      mobile,
      student,
      studentUserId,
    });

    if (!availability.available) {
      return sendError(
        res,
        409,
        "This mobile number is already registered or assigned to another Student."
      );
    }

    const otpData = await createOtp(mobile, "studentMobileSetup");

    try {
      await sendOtpSms(mobile, otpData.otpForDelivery);
    } catch (smsError) {
      try {
        await discardUndeliveredOtp({
          otpRecordId: otpData.otpRecordId,
          otpHash: otpData.otpHash,
        });
      } catch {
        // Do not expose internal errors or OTP details.
      }

      throw smsError;
    }

    return res.status(200).json({
      success: true,
      message: "Student mobile verification OTP sent successfully.",
      expiresAt: otpData.expiresAt,
    });
  } catch (error) {
    if (error.message === "OTP_RESEND_COOLDOWN") {
      return sendError(
        res,
        429,
        "Please wait before requesting another OTP."
      );
    }

    if (
      typeof error.message === "string" &&
      error.message.startsWith("SMS_PROVIDER_")
    ) {
      return sendError(
        res,
        503,
        "OTP delivery is currently unavailable."
      );
    }

    return next(error);
  }
}

// 2. Verify the OTP sent to the Student mobile.
export async function verifyStudentMobileOtp(req, res, next) {
  try {
    const parsed = verifyStudentMobileOtpSchema.safeParse(req.body);

    if (!parsed.success) {
      return sendError(res, 400, "Invalid mobile or OTP details.");
    }

    const mobile = normalizeStudentMobile(parsed.data);

    if (!mobile) {
      return sendError(res, 400, INVALID_MOBILE_MESSAGE);
    }

    const student = req.studentProfile;

    if (!student || student.parentUser?.toString() !== req.user.id) {
      return sendError(res, 404, "Student profile not found.");
    }

    let studentUserId = student.studentUser || null;

    if (studentUserId) {
      const linkedStudentUser = await User.findOne({
        _id: studentUserId,
        role: "student",
        status: "active",
      }).select("_id mobileNumber");

      if (!linkedStudentUser) {
        return sendError(
          res,
          409,
          "The linked Student login account is unavailable."
        );
      }

      if (linkedStudentUser.mobileNumber === mobile) {
        return sendError(
          res,
          409,
          "This mobile number is already the Student login mobile."
        );
      }
    }

    const availability = await checkMobileAvailability({
      mobile,
      student,
      studentUserId,
    });

    if (!availability.available) {
      return sendError(
        res,
        409,
        "This mobile number is already registered or assigned to another Student."
      );
    }

    const result = await verifyOtp(
      mobile,
      "studentMobileSetup",
      parsed.data.otp
    );

    if (!result.verified) {
      return sendError(res, 400, INVALID_OTP_MESSAGE);
    }

    return res.status(200).json({
      success: true,
      message: "Student mobile verified successfully.",
      verificationToken: result.verificationToken,
      expiresAt: result.expiresAt,
    });
  } catch (error) {
    return next(error);
  }
}
// 3. Confirm Student login setup using the Parent's current password.
export async function confirmStudentLoginSetup(req, res, next) {
  const parsed = confirmStudentLoginSetupSchema.safeParse(req.body);

  if (!parsed.success) {
    return sendError(res, 400, "Invalid Student login setup details.");
  }

  const mobile = normalizeStudentMobile(parsed.data);

  if (!mobile) {
    return sendError(res, 400, INVALID_MOBILE_MESSAGE);
  }

  const session = await mongoose.startSession();

  let outcome = null;

  try {
    await session.withTransaction(async () => {
      outcome = null;

      // Load the authenticated Parent and explicitly include passwordHash.
      const parent = await User.findOne({
        _id: req.user.id,
        role: "parent",
        status: "active",
      })
        .select("+passwordHash")
        .session(session);

      if (!parent) {
        outcome = {
          status: 404,
          message: "Parent account not found or unavailable.",
        };
        return;
      }

      const passwordMatches = await bcrypt.compare(
        parsed.data.currentPassword,
        parent.passwordHash
      );

      if (!passwordMatches) {
        outcome = {
          status: 401,
          message: "The Parent's current password is incorrect.",
        };
        return;
      }

      // Recheck ownership inside the transaction.
      const student = await Student.findOne({
        _id: req.params.studentId,
        parentUser: parent._id,
        status: "active",
      }).session(session);

      if (!student) {
        outcome = {
          status: 404,
          message: "Student profile not found.",
        };
        return;
      }

      let linkedStudentUser = null;

      if (student.studentUser) {
        linkedStudentUser = await User.findOne({
          _id: student.studentUser,
          role: "student",
          status: "active",
        }).session(session);

        if (!linkedStudentUser) {
          outcome = {
            status: 409,
            message: "The linked Student login account is unavailable.",
          };
          return;
        }

        if (linkedStudentUser.mobileNumber === mobile) {
          outcome = {
            status: 409,
            message:
              "This mobile number is already the Student login mobile.",
          };
          return;
        }
      }

      const availability = await checkMobileAvailability({
        mobile,
        student,
        studentUserId: linkedStudentUser?._id || null,
        session,
      });

      if (!availability.available) {
        outcome = {
          status: 409,
          message:
            "This mobile number is already registered or assigned to another Student.",
        };
        return;
      }

      // Consume the single-use OTP verification grant.
      await consumeVerificationGrant({
        mobile,
        purpose: "studentMobileSetup",
        token: parsed.data.verificationToken,
        session,
      });

      const now = new Date();

      if (linkedStudentUser) {
        // Existing Student login: preserve User ID and password.
        const updatedUser = await User.findOneAndUpdate(
          {
            _id: linkedStudentUser._id,
            role: "student",
            status: "active",
            mobileNumber: linkedStudentUser.mobileNumber,
          },
          {
            $set: {
              mobileNumber: mobile,
              mobileVerifiedAt: now,
            },
          },
          {
            session,
            returnDocument: "after",
            runValidators: true,
          }
        );

        if (!updatedUser) {
          throw new Error("STUDENT_LOGIN_USER_UPDATE_CONFLICT");
        }

        const updatedStudent = await Student.findOneAndUpdate(
          {
            _id: student._id,
            parentUser: parent._id,
            studentUser: linkedStudentUser._id,
          },
          {
            $set: {
              studentMobile: mobile,
            },
          },
          {
            session,
            returnDocument: "after",
            runValidators: true,
          }
        );

        if (!updatedStudent) {
          throw new Error("STUDENT_PROFILE_UPDATE_CONFLICT");
        }

        // Revoke only this Student's sessions.
        await revokeAllUserSessions(linkedStudentUser._id, session);

        outcome = {
          status: 200,
          message: "Student login mobile updated successfully.",
          action: "updated",
        };

        return;
      }

      // First Student login: use the Parent's current password as
      // the initial Student password, but store only its bcrypt hash.
      const passwordHash = await bcrypt.hash(
        parsed.data.currentPassword,
        12
      );

      const newStudentUser = new User({
        fullName: student.fullName,
        mobileNumber: mobile,
        passwordHash,
        role: "student",
        mobileVerifiedAt: now,
        status: "active",
      });

      await newStudentUser.save({ session });

      const updatedStudent = await Student.findOneAndUpdate(
        {
          _id: student._id,
          parentUser: parent._id,
          studentUser: null,
        },
        {
          $set: {
            studentUser: newStudentUser._id,
            studentMobile: mobile,
          },
        },
        {
          session,
          returnDocument: "after",
          runValidators: true,
        }
      );

      if (!updatedStudent) {
        throw new Error("STUDENT_LOGIN_SETUP_CONFLICT");
      }

      outcome = {
        status: 201,
        message: "Student login created successfully.",
        action: "created",
      };
    });

    if (!outcome) {
      return sendError(
        res,
        500,
        "Student login setup could not be completed."
      );
    }

    if (outcome.status >= 400) {
      return sendError(res, outcome.status, outcome.message);
    }

    return res.status(outcome.status).json({
      success: true,
      message: outcome.message,
      action: outcome.action,
    });
  } catch (error) {
    if (
      [
        "STUDENT_LOGIN_USER_UPDATE_CONFLICT",
        "STUDENT_PROFILE_UPDATE_CONFLICT",
        "STUDENT_LOGIN_SETUP_CONFLICT",
      ].includes(error.message)
    ) {
      return sendError(
        res,
        409,
        "Student login details changed. Please try again."
      );
    }

    if (error.message === "VERIFICATION_GRANT_INVALID_OR_EXPIRED") {
      return sendError(res, 400, INVALID_GRANT_MESSAGE);
    }

    if (error.code === 11000) {
      return sendError(
        res,
        409,
        "This mobile number is already registered or assigned to another Student."
      );
    }

    return next(error);
  } finally {
    await session.endSession();
  }
}


