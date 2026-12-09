
import mongoose from "mongoose";

import Student from "../students/studentModel.mjs";
import Lead from "../leads/leadModel.mjs";

export async function requireStudentDocumentAccess(
    req,
    res,
    next
) {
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
                message: "Authentication required. Please log in.",
            });
        }

        // Parent and student can access only their own profile.
        if (role === "parent" || role === "student") {
            const ownershipFilter =
                role === "parent"
                    ? { parentUser: userId }
                    : { studentUser: userId };

            const student = await Student.findOne({
                _id: studentId,
                status: "active",
                ...ownershipFilter,
            });

            if (!student) {
                return res.status(404).json({
                    success: false,
                    message: "Student profile not found.",
                });
            }

            req.studentProfile = student;
            req.studentDocumentAccess = "owner";

            return next();
        }

        const staffRoles = [
            "superAdmin",
            "managerAdmin",
            "telecaller",
            "collegeAdmin",
            "consultationAdmin",
        ];

        if (!staffRoles.includes(role)) {
            return res.status(403).json({
                success: false,
                message: "You are not authorized to access these documents.",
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

        // Super Admin and Manager Admin have global staff access.
        // They do not need an assigned Lead.
        if (
            role === "superAdmin" ||
            role === "managerAdmin"
        ) {
            req.studentProfile = student;
            req.studentDocumentAccess = "staff";

            return next();
        }

        // Other staff members must have an active assigned Lead.
        const leadFilter = {
            student: student._id,
            isActive: true,
        };

        if (role === "telecaller") {
            leadFilter.assignedTelecaller = userId;
        } else if (role === "collegeAdmin") {
            leadFilter.assignedAdmin = userId;
            leadFilter.assignedAdminRole = "college_admin";
        } else if (role === "consultationAdmin") {
            leadFilter.assignedAdmin = userId;
            leadFilter.assignedAdminRole = "consultation_admin";
        }

        const authorizedLead = await Lead.exists(leadFilter);

        if (!authorizedLead) {
            return res.status(404).json({
                success: false,
                message: "Student profile not found.",
            });
        }

        req.studentProfile = student;
        req.studentDocumentAccess = "staff";

        return next();
    } catch (error) {
        return next(error);
    }
}
