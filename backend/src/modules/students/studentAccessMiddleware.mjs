
import mongoose from "mongoose";
import Student from "./studentModel.mjs";
import Lead from "../leads/leadModel.mjs";
import User from "../users/userModel.mjs";
import College from "../colleges/collegeModel.mjs";

// Parent/student-only operations.
// Keep this middleware on routes that modify student data.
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

// College Admin and College Staff access.
// Only accepted leads belonging to their college are accessible.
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
      assignedAdmin:
        role === "collegeAdmin" ? userId : college.collegeAdmin,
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

// View access for authorized users.
export async function requireStudentProfileViewAccess(req, res, next) {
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

    if (role === "superAdmin" || role === "managerAdmin") {
      req.studentProfile = student;
      req.studentProfileVisibility = "full";
      return next();
    }

    if (role === "parent" || role === "student") {
      const ownershipFilter =
        role === "parent"
          ? { parentUser: userId }
          : { studentUser: userId };

      const isOwner = await Student.exists({
        _id: student._id,
        ...ownershipFilter,
      });

      if (!isOwner) {
        return res.status(404).json({
          success: false,
          message: "Student profile not found.",
        });
      }

      req.studentProfile = student;
      req.studentProfileVisibility = "owner";
      return next();
    }

    if (role === "collegeAdmin" || role === "collegeStaff") {
      let college;
      let assignedAdmin = userId;

      if (role === "collegeAdmin") {
        college = await College.findOne({
          collegeAdmin: userId,
        }).select("_id");
      } else {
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

        if (staff.permissions?.viewStudents !== true) {
          return res.status(403).json({
            success: false,
            message: "You do not have permission to view students.",
          });
        }

        college = await College.findById(staff.college)
          .select("_id collegeAdmin");

        assignedAdmin = college?.collegeAdmin;
      }

      if (!college) {
        return res.status(404).json({
          success: false,
          message: "College not found.",
        });
      }

      const acceptedLead = await Lead.exists({
        student: student._id,
        isActive: true,
        assignedAdmin,
        assignedAdminRole: "collegeAdmin",
        interestedColleges: college._id,
        status: "accepted",
      });

      if (!acceptedLead) {
        return res.status(404).json({
          success: false,
          message: "Student profile not found.",
        });
      }

      req.studentProfile = student;
      req.studentProfileVisibility = "full";
      return next();
    }

    return res.status(403).json({
      success: false,
      message: "You are not authorized to view student profiles.",
    });
  } catch (error) {
    return next(error);
  }
}
