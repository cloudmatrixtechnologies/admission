
import mongoose from "mongoose";

import User from "../users/userModel.mjs";
import Lead from "../leads/leadModel.mjs";

export const getConsultationDashboardStats = async (consultationAdminId) => {
    if (!mongoose.Types.ObjectId.isValid(consultationAdminId)) {
        const error = new Error("Invalid Consultation Admin ID.");
        error.statusCode = 400;
        throw error;
    }

    const adminId = new mongoose.Types.ObjectId(consultationAdminId);

    const assignedLeadQuery = {
        assignedAdmin: adminId,
        assignedAdminRole: "consultationAdmin",
        isActive: true,
    };

    const [
        consultationAccountCount,
        totalAllocatedLeads,
        pendingVerificationCount,
        confirmedAdmissionCount,
        collegeWiseLeads,
    ] = await Promise.all([
        // Total Consultation Staff accounts created by this admin.
        User.countDocuments({
            role: "consultationStaff",
            createdBy: adminId,
        }),

        // Total leads allocated to this Consultation Admin.
        Lead.countDocuments(assignedLeadQuery),

        // Leads waiting for verification.
        Lead.countDocuments({
            ...assignedLeadQuery,
            status: "under_review",
        }),

        // Confirmed admissions.
        Lead.countDocuments({
            ...assignedLeadQuery,
            status: "converted",
        }),

        // College-wise allocated lead count.
        Lead.aggregate([
            {
                $match: assignedLeadQuery,
            },
            {
                $unwind: "$interestedColleges",
            },
            {
                $group: {
                    _id: "$interestedColleges",
                    leadCount: { $sum: 1 },
                },
            },
            {
                $lookup: {
                    from: "colleges",
                    localField: "_id",
                    foreignField: "_id",
                    as: "collegeDetails",
                },
            },
            {
                $unwind: {
                    path: "$collegeDetails",
                    preserveNullAndEmptyArrays: true,
                },
            },
            {
                $project: {
                    _id: 0,
                    collegeId: "$_id",
                    collegeName: {
                        $ifNull: [
                            "$collegeDetails.collegeName",
                            "Unknown College",
                        ],
                    },
                    leadCount: 1,
                },
            },
            {
                $sort: {
                    leadCount: -1,
                },
            },
        ]),
    ]);

    return {
        consultationAccountCount,
        totalAllocatedLeads,
        pendingVerificationCount,
        confirmedAdmissionCount,
        collegeWiseLeads,
    };
};
