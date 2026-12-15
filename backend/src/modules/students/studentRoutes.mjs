
import { Router } from "express";

import {
  addEducationController,
  updateEducationController,
  deleteEducationController,
} from "./educationController.mjs";

import { requireAuth } from "../auth/authMiddleware.mjs";
import { allowRoles } from "../auth/roleMiddleware.mjs";

import {
  requireStudentProfileAccess,
  requireStudentProfileViewAccess,
} from "./studentAccessMiddleware.mjs";
import { addStudentController } from "./addStudentController.mjs";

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
// Parent, student and authorized staff can access.
router.get(
  "/:studentId/documents",
  requireAuth,
  requireStudentDocumentAccess,
  getStudentDocumentsController
);

// View a student document.
// Owners receive a temporary URL; authorized staff receive a backend stream.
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

// // Retrieve all student profiles belonging to the logged-in user.
// router.get("/", requireAuth, async (req, res, next) => {
//   try {
//     const userId = req.user.id;
//     const role = req.user.role;

//     let ownershipFilter;

//     if (role === "parent") {
//       ownershipFilter = { parentUser: userId };
//     } else if (role === "student") {
//       ownershipFilter = { studentUser: userId };
//     } else {
//       return res.status(403).json({
//         success: false,
//         message: "You are not authorized to access student profiles.",
//       });
//     }

//     const students = await Student.find({
//       ...ownershipFilter,
//       status: "active",
//     })
//       .select(
//         "studentId fullName email dateOfBirth gender religion caste community motherTongue bloodGroup parentRelationship academic educationHistory status createdAt"
//       )
//       .sort({ createdAt: -1 })
//       .lean();

//     return res.status(200).json({
//       success: true,
//       message: "Student profiles retrieved successfully.",
//       count: students.length,
//       students: students.map((student) => ({
//         id: student._id.toString(),
//         studentId: student.studentId,
//         parentRelationship: student.parentRelationship,
//         fullName: student.fullName,
//         email: student.email,
//         dateOfBirth: student.dateOfBirth,
//         gender: student.gender,
//         religion: student.religion,
//         caste: student.caste,
//         community: student.community,
//         motherTongue: student.motherTongue,
//         bloodGroup: student.bloodGroup,
//         academic: student.academic,
//         educationHistory: student.educationHistory,
//         status: student.status,
//         createdAt: student.createdAt,
//       })),
//     });
//   } catch (error) {
//     return next(error);
//   }
// });


// Retrieve student profiles.
// Parent and Student can view their own profiles.
// Super Admin and Manager Admin can view all active profiles.
router.get("/", requireAuth, async (req, res, next) => {
  try {
    const userId = req.user.id;
    const role = req.user.role;

    let ownershipFilter = {};

    if (role === "parent") {
      ownershipFilter = { parentUser: userId };
    } else if (role === "student") {
      ownershipFilter = { studentUser: userId };
    } else if (role === "superAdmin" || role === "managerAdmin") {
      // These roles can view all active registered students.
      ownershipFilter = {};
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
        "studentId fullName email dateOfBirth gender religion caste community motherTongue bloodGroup parentRelationship academic educationHistory status createdAt"
      )
      .sort({ createdAt: -1 })
      .lean();

    return res.status(200).json({
      success: true,
      message: "Student profiles retrieved successfully.",
      count: students.length,
      students: students.map((student) => ({
        id: student._id.toString(),
        studentId: student.studentId,
        parentRelationship: student.parentRelationship,
        fullName: student.fullName,
        email: student.email,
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
      })),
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

      // Owners and authorized users with full visibility can see email.
      if (visibility === "owner" || visibility === "full") {
        response.email = student.email;
      }

      // Only full visibility includes student and parent account details.
      if (visibility === "full") {
        const [studentAccount, parentAccount] = await Promise.all([
          User.findById(student.studentUser)
            .select("fullName mobileNumber role mobileVerifiedAt status")
            .lean(),

          User.findById(student.parentUser)
            .select("fullName mobileNumber role mobileVerifiedAt status")
            .lean(),
        ]);

        response.studentMobile = studentAccount?.mobileNumber ?? null;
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

export default router;
