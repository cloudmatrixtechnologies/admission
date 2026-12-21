
import mongoose from "mongoose";

import Student from "../students/studentModel.mjs";
import Lead from "../leads/leadModel.mjs";
import User from "../users/userModel.mjs";
import College from "../colleges/collegeModel.mjs";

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
            "consultationStaff",
        ];

        // College Admin and College Staff access.
        if (
            role === "collegeAdmin" ||
            role === "collegeStaff"
        ) {
            let college;
            let collegeAdminId = userId;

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

                if (staff.permissions?.viewCertificates !== true) {
                    return res.status(403).json({
                        success: false,
                        message: "You do not have permission to view certificates.",
                    });
                }

                college = await College.findById(
                    staff.college
                ).select("_id collegeAdmin");

                if (college) {
                    collegeAdminId = college.collegeAdmin;
                }
            }

            if (!college) {
                return res.status(404).json({
                    success: false,
                    message: "College not found.",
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

            const acceptedLead = await Lead.exists({
                student: studentId,
                assignedAdmin: collegeAdminId,
                assignedAdminRole: "collegeAdmin",
                interestedColleges: college._id,
                status: "accepted",
                isActive: true,
            });

            if (!acceptedLead) {
                return res.status(403).json({
                    success: false,
                    message: "Documents are available only for accepted leads belonging to your college.",
                });
            }

            req.studentProfile = student;
            req.studentDocumentAccess = "staff";

            return next();
        }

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
        if (
            role === "superAdmin" ||
            role === "managerAdmin"
        ) {
            req.studentProfile = student;
            req.studentDocumentAccess = "staff";

            return next();
        }

        const leadFilter = {
            student: student._id,
            isActive: true,
        };

        if (role === "telecaller") {
            leadFilter.assignedTelecaller = userId;
        } else if (role === "consultationAdmin") {
            leadFilter.assignedAdmin = userId;
            leadFilter.assignedAdminRole = "consultationAdmin";
            leadFilter.status = {
                $in: ["accepted", "re_requested"],
            };
        }
        else if (role === "consultationStaff") {
    const staff = await User.findOne({
        _id: userId,
        role: "consultationStaff",
        status: "active",
    }).select("createdBy permissions");

    if (!staff || !staff.createdBy) {
        return res.status(403).json({
            success: false,
            message: "Consultation Staff account not found.",
        });
    }

    if (staff.permissions?.viewCertificates !== true) {
        return res.status(403).json({
            success: false,
            message: "You do not have permission to view certificates.",
        });
    }

    const consultationAdmin = await User.findOne({
        _id: staff.createdBy,
        role: "consultationAdmin",
        status: "active",
    }).select("_id");

    if (!consultationAdmin) {
        return res.status(403).json({
            success: false,
            message: "Associated Consultation Admin not found.",
        });
    }

    leadFilter.assignedAdmin = consultationAdmin._id;
    leadFilter.assignedAdminRole = "consultationAdmin";
    leadFilter.status = {
        $in: ["accepted", "re_requested"],
    };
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

export function requireStudentDocumentOwner(
    req,
    res,
    next
) {
    if (req.studentDocumentAccess !== "owner") {
        return res.status(403).json({
            success: false,
            message: "Only the parent or student can download this document.",
        });
    }

    return next();
}
