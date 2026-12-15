
import mongoose from "mongoose";
import Student from "./studentModel.mjs";
import Lead from "../leads/leadModel.mjs";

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

    // College Admin can view only students assigned to them.
    if (role === "collegeAdmin") {
      const assignedLeads = await Lead.find({
        student: student._id,
        isActive: true,
        assignedAdmin: userId,
        assignedAdminRole: "collegeAdmin",
      })
        .select("status")
        .lean();

      if (assignedLeads.length === 0) {
        return res.status(404).json({
          success: false,
          message: "Student profile not found.",
        });
      }

      const hasFullAccess = assignedLeads.some(
        (lead) =>
          lead.status === "accepted" ||
          lead.status === "re_requested"
      );

      req.studentProfile = student;
      req.studentProfileVisibility = hasFullAccess
        ? "full"
        : "academic";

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
