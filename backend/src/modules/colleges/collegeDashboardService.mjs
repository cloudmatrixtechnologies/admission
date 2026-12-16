
import mongoose from "mongoose";

import College from "./collegeModel.mjs";
import Lead from "../leads/leadModel.mjs";

function validateUserId(userId) {
    if (!mongoose.isValidObjectId(userId)) {
        const error = new Error("Invalid college admin ID.");
        error.statusCode = 400;
        throw error;
    }
}

export async function getCollegeDashboardStats(collegeAdminId) {
    validateUserId(collegeAdminId);

    const collegeQuery = {
        collegeAdmin: collegeAdminId,
    };

    const leadQuery = {
        assignedAdmin: collegeAdminId,
        assignedAdminRole: "collegeAdmin",
        isActive: true,
    };

    const [
        collegeAccountCount,
        totalAllocatedLeads,
        pendingVerification,
        confirmedAdmission,
    ] = await Promise.all([
        College.countDocuments(collegeQuery),

        Lead.countDocuments(leadQuery),

        Lead.countDocuments({
            ...leadQuery,
            status: "under_review",
        }),

        Lead.countDocuments({
            ...leadQuery,
            status: "converted",
        }),
    ]);

    return {
        collegeAccountCount,
        totalAllocatedLeads,
        pendingVerification,
        confirmedAdmission,
    };
}
