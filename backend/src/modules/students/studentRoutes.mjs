
import { Router } from "express";

import {
  addEducationController,
  updateEducationController,
  deleteEducationController,
  getStudentMarksController,
} from "./educationController.mjs";

import { requireAuth } from "../auth/authMiddleware.mjs";
import { allowRoles } from "../auth/roleMiddleware.mjs";

import {
  requireStudentProfileAccess,
  requireStudentProfileViewAccess,
  requireCollegeStudentProfileAccess,
} from "./studentAccessMiddleware.mjs";

import { addStudentController } from "./addStudentController.mjs";
import {
  requestStudentMobileOtp,
  verifyStudentMobileOtp,
  confirmStudentLoginSetup,
} from "./studentLoginMobileController.mjs";

import { receiveAndValidateStudentPhoto } from "./studentPhotoValidation.mjs";
import { uploadStudentPhotoController } from "./studentPhotoController.mjs";
import { getStudentPhotoController } from "./getStudentPhotoController.mjs";

import wishlistRoutes from "../wishlist/wishlistRoutes.mjs";
import { updateStudentController } from "./updateStudentController.mjs";
import familyRoutes from "../family/familyRoutes.mjs";

import {
  uploadStudentDocumentController,
  getStudentDocumentsController,
  viewStudentDocumentController,
  downloadStudentDocumentController,
} from "../studentDocuments/studentDocumentController.mjs";

import {
  requireStudentDocumentAccess,
  requireStudentDocumentOwner,
} from "../studentDocuments/studentDocumentAccessMiddleware.mjs";

import {
  receiveStudentDocument,
} from "../studentDocuments/studentDocumentUpload.mjs";

import {
  validateStudentDocument,
  handleStudentDocumentUploadError,
} from "../studentDocuments/studentDocumentValidation.mjs";

import Student from "./studentModel.mjs";
import User from "../users/userModel.mjs";
import Lead from "../leads/leadModel.mjs";

const router = Router();

// Student-specific wishlist routes.
router.use("/:studentId/wishlist", wishlistRoutes);

// Student-specific family routes.
router.use("/:studentId/family", familyRoutes);

// Add a new student profile.
router.post(
  "/",
  requireAuth,
  allowRoles("parent"),
  addStudentController
);

// Set up or update a Student's separate login mobile.
router.post(
  "/:studentId/login-mobile/request",
  requireAuth,
  allowRoles("parent"),
  requireStudentProfileAccess,
  requestStudentMobileOtp
);

// Verify the Student login mobile OTP.
router.post(
  "/:studentId/login-mobile/verify",
  requireAuth,
  allowRoles("parent"),
  requireStudentProfileAccess,
  verifyStudentMobileOtp
);

// Confirm Student login setup using the Parent's current password.
router.post(
  "/:studentId/login-mobile/confirm",
  requireAuth,
  allowRoles("parent"),
  requireStudentProfileAccess,
  confirmStudentLoginSetup
);

// Upload or replace a student photo.
router.put(
  "/:studentId/photo",
  requireAuth,
  requireStudentProfileAccess,
  receiveAndValidateStudentPhoto,
  uploadStudentPhotoController
);

// View a student photo securely.
router.get(
  "/:studentId/photo",
  requireAuth,
  requireStudentProfileAccess,
  getStudentPhotoController
);

// Upload a student document.
router.post(
  "/:studentId/documents",
  requireAuth,
  requireStudentProfileAccess,
  receiveStudentDocument,
  validateStudentDocument,
  uploadStudentDocumentController,
  handleStudentDocumentUploadError
);

// List student documents.
router.get(
  "/:studentId/documents",
  requireAuth,
  requireStudentDocumentAccess,
  getStudentDocumentsController
);

// View a student document.
router.get(
  "/:studentId/documents/:documentId/view",
  requireAuth,
  requireStudentDocumentAccess,
  viewStudentDocumentController
);

// Download a student document.
// Only the parent or student who owns the profile can download.
router.get(
  "/:studentId/documents/:documentId/download",
  requireAuth,
  requireStudentDocumentAccess,
  requireStudentDocumentOwner,
  downloadStudentDocumentController
);

// Retrieve student profiles.
router.get("/", requireAuth, async (req, res, next) => {
  try {
    const userId = req.user.id;
    const role = req.user.role;

    let ownershipFilter = {};
    let assignedStaff = false;
    let fullVisibilityStudentIds = new Set();

    if (role === "parent") {
      ownershipFilter = { parentUser: userId };
    } else if (role === "student") {
      ownershipFilter = { studentUser: userId };
    } else if (role === "superAdmin" || role === "managerAdmin") {
      ownershipFilter = {};
    } else if (
      role === "collegeAdmin" ||
      role === "consultationAdmin"
    ) {
      assignedStaff = true;

      // Find only active Leads assigned to this user
      // under their exact admin role.
      const assignedLeads = await Lead.find({
        assignedAdmin: userId,
        assignedAdminRole: role,
        isActive: true,
      })
        .select("student status")
        .lean();

      const assignedStudentIds = [
        ...new Set(
          assignedLeads
            .filter((lead) => lead.student)
            .map((lead) => lead.student.toString())
        ),
      ];

      // A Student receives full visibility if at least one
      // matching active Lead is accepted or re_requested.
      fullVisibilityStudentIds = new Set(
        assignedLeads
          .filter(
            (lead) =>
              lead.student &&
              ["accepted", "re_requested"].includes(lead.status)
          )
          .map((lead) => lead.student.toString())
      );

      // Never return Students without an active matching assignment.
      ownershipFilter = {
        _id: { $in: assignedStudentIds },
      };
    } else {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to access student profiles.",
      });
    }

    const students = await Student.find({
      ...ownershipFilter,
      status: "active",
    })
      .select(
        "studentId fullName email studentMobile studentUser dateOfBirth gender religion caste community motherTongue bloodGroup parentRelationship academic educationHistory status createdAt"
      )
      .sort({ createdAt: -1 })
      .lean();

    // Only fetch linked Student accounts for records where
    // the current user is allowed to see the Student mobile.
    const studentsWithMobileVisibility = students.filter(
      (student) =>
        !assignedStaff ||
        fullVisibilityStudentIds.has(student._id.toString())
    );

    const studentUserIds = studentsWithMobileVisibility
      .map((student) => student.studentUser)
      .filter(Boolean);

    const studentAccounts = await User.find({
      _id: { $in: studentUserIds },
    })
      .select("_id mobileNumber")
      .lean();

    const studentMobileMap = new Map(
      studentAccounts.map((account) => [
        account._id.toString(),
        account.mobileNumber,
      ])
    );

    const studentResponses = students.map((student) => {
      const response = {
        id: student._id.toString(),
        studentId: student.studentId,
        parentRelationship: student.parentRelationship,
        fullName: student.fullName,
        dateOfBirth: student.dateOfBirth,
        gender: student.gender,
        religion: student.religion,
        caste: student.caste,
        community: student.community,
        motherTongue: student.motherTongue,
        bloodGroup: student.bloodGroup,
        academic: student.academic,
        educationHistory: student.educationHistory,
        status: student.status,
        createdAt: student.createdAt,
      };

      // Owners and SuperAdmin/ManagerAdmin retain the existing
      // email visibility. Assigned staff receive email and
      // Student mobile only after accepted or re_requested.
      if (
        !assignedStaff ||
        fullVisibilityStudentIds.has(student._id.toString())
      ) {
        response.email = student.email;

        response.studentMobile =
          (student.studentUser
            ? studentMobileMap.get(student.studentUser.toString())
            : null) ??
          student.studentMobile ??
          null;
      }

      return response;
    });

    return res.status(200).json({
      success: true,
      message: "Student profiles retrieved successfully.",
      count: studentResponses.length,
      students: studentResponses,
    });
  } catch (error) {
    return next(error);
  }
});

// Update an existing student profile.
router.patch(
  "/:studentId",
  requireAuth,
  requireStudentProfileAccess,
  updateStudentController
);

// Retrieve one student profile.
// Access and visibility are controlled by requireStudentProfileViewAccess.
router.get(
  "/:studentId",
  requireAuth,
  requireStudentProfileViewAccess,
  async (req, res, next) => {
    try {
      const student = req.studentProfile;
      const visibility = req.studentProfileVisibility;

      const response = {
        id: student._id.toString(),
        studentId: student.studentId,
        parentRelationship: student.parentRelationship,
        fullName: student.fullName,
        dateOfBirth: student.dateOfBirth,
        gender: student.gender,
        religion: student.religion,
        caste: student.caste,
        community: student.community,
        motherTongue: student.motherTongue,
        bloodGroup: student.bloodGroup,
        academic: student.academic,
        educationHistory: student.educationHistory,
        status: student.status,
        createdAt: student.createdAt,
      };

      if (visibility === "owner" || visibility === "full") {
        response.email = student.email;

        const [studentAccount, parentAccount] = await Promise.all([
          student.studentUser
            ? User.findById(student.studentUser)
                .select("fullName mobileNumber role mobileVerifiedAt status")
                .lean()
            : null,

          User.findById(student.parentUser)
            .select("fullName mobileNumber role mobileVerifiedAt status")
            .lean(),
        ]);

        response.studentMobile =
          studentAccount?.mobileNumber ??
          student.studentMobile ??
          null;

        response.studentAccount = studentAccount ?? null;
        response.parentAccount = parentAccount ?? null;
      }

      return res.status(200).json({
        success: true,
        message: "Student profile retrieved successfully.",
        student: response,
      });
    } catch (error) {
      return next(error);
    }
  }
);

// College Admin and authorized College Staff can view accepted student details.
router.get(
  "/:studentId/college-view",
  requireAuth,
  requireCollegeStudentProfileAccess,
  (req, res) => {
    const student = req.studentProfile;

    return res.status(200).json({
      success: true,
      message: "Accepted student details retrieved successfully.",
      student: {
        id: student._id.toString(),
        studentId: student.studentId,
        fullName: student.fullName,
        email: student.email,
        dateOfBirth: student.dateOfBirth,
        gender: student.gender,
        academic: student.academic,
        status: student.status,
      },
    });
  }
);

// Add one education qualification.
router.post(
  "/:studentId/education",
  requireAuth,
  requireStudentProfileAccess,
  addEducationController
);

// Update one education qualification.
router.patch(
  "/:studentId/education/:educationId",
  requireAuth,
  requireStudentProfileAccess,
  updateEducationController
);

// Delete one education qualification.
router.delete(
  "/:studentId/education/:educationId",
  requireAuth,
  requireStudentProfileAccess,
  deleteEducationController
);

// View student marks securely.
router.get(
  "/:studentId/marks",
  requireAuth,
  requireStudentProfileViewAccess,
  getStudentMarksController
);

export default router;
