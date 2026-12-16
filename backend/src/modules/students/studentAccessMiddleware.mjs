
import mongoose from "mongoose";
import Student from "./studentModel.mjs";
import Lead from "../leads/leadModel.mjs";
import User from "../users/userModel.mjs";
import College from "../colleges/collegeModel.mjs";
export async function requireStudentProfileAccess(req, res, next) {
  try {
    const studentId = req.params.studentId;

    if (!mongoose.isObjectIdOrHexString(studentId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid student profile ID.",
      });
    }

    const userId = req.user?.id;
    const role = req.user?.role;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Authentication required. Please log in.",
      });
    }

    let ownershipFilter;
  
    if (role === "parent") {
      ownershipFilter = { parentUser: userId };
    } else if (role === "student") {
      ownershipFilter = { studentUser: userId };
    } else {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to access student profiles.",
      });
    }

    const student = await Student.findOne({
      _id: studentId,
      ...ownershipFilter,
    });

    if (!student || student.status !== "active") {
      // Do not reveal whether another user's profile exists.
      return res.status(404).json({
        success: false,
        message: "Student profile not found.",
      });
    }

    req.studentProfile = student;

    return next();
  } catch (error) {
    return next(error);
  }
}
export async function requireCollegeStudentProfileAccess(req, res, next) {
  try {
    const studentId = req.params.studentId;
    const userId = req.user?.id;
    const role = req.user?.role;

    if (!mongoose.isObjectIdOrHexString(studentId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid student profile ID.",
      });
    }

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
    }

    let college;
    let permissions = {};

    if (role === "collegeAdmin") {
      college = await College.findOne({
        collegeAdmin: userId,
      }).select("_id");
    } else if (role === "collegeStaff") {
      const staff = await User.findOne({
        _id: userId,
        role: "collegeStaff",
        status: "active",
      }).select("college permissions");

      if (!staff?.college) {
        return res.status(403).json({
          success: false,
          message: "College Staff account not found.",
        });
      }

      permissions = staff.permissions || {};

      if (permissions.viewStudents !== true) {
        return res.status(403).json({
          success: false,
          message: "You do not have permission to view students.",
        });
      }

      college = await College.findById(staff.college)
        .select("_id collegeAdmin");
    } else {
      return res.status(403).json({
        success: false,
        message: "Access denied.",
      });
    }

    if (!college) {
      return res.status(404).json({
        success: false,
        message: "College not found.",
      });
    }

    const acceptedLead = await Lead.findOne({
      student: studentId,
      assignedAdmin: role === "collegeAdmin"
        ? userId
        : college.collegeAdmin,
      assignedAdminRole: "collegeAdmin",
      interestedColleges: college._id,
      status: "accepted",
      isActive: true,
    }).select("_id");

    if (!acceptedLead) {
      return res.status(403).json({
        success: false,
        message: "Accepted student lead not found for your college.",
      });
    }

    const student = await Student.findOne({
      _id: studentId,
      status: "active",
    });

    if (!student) {
      return res.status(404).json({
        success: false,
        message: "Student profile not found.",
      });
    }

    req.studentProfile = student;
    return next();
  } catch (error) {
    return next(error);
  }
}