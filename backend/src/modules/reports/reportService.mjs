
import mongoose from "mongoose";
import Lead from "../leads/leadModel.mjs";

const createError = (message, statusCode = 400) =>
  Object.assign(new Error(message), { statusCode });

const validateObjectId = (id, fieldName) => {
  if (!mongoose.isValidObjectId(id)) {
    throw createError(`Invalid ${fieldName}`);
  }
};

const buildDateFilter = (filters = {}) => {
  const dateFilter = {};

  if (filters.startDate) {
    const startDate = new Date(filters.startDate);

    if (Number.isNaN(startDate.getTime())) {
      throw createError("Invalid start date");
    }

    dateFilter.$gte = startDate;
  }

  if (filters.endDate) {
    const endDate = new Date(filters.endDate);

    if (Number.isNaN(endDate.getTime())) {
      throw createError("Invalid end date");
    }

    endDate.setHours(23, 59, 59, 999);
    dateFilter.$lte = endDate;
  }

  if (
    dateFilter.$gte &&
    dateFilter.$lte &&
    dateFilter.$gte > dateFilter.$lte
  ) {
    throw createError("Start date cannot be after end date");
  }

  return Object.keys(dateFilter).length
    ? { createdAt: dateFilter }
    : {};
};

const buildMatchFilter = (filters = {}) => {
  const match = {
    isActive: true,
    ...buildDateFilter(filters),
  };

  if (filters.assignedTelecaller) {
    validateObjectId(filters.assignedTelecaller, "Telecaller ID");

    match.assignedTelecaller = new mongoose.Types.ObjectId(
      filters.assignedTelecaller
    );
  }

  if (filters.assignedAdmin) {
    validateObjectId(filters.assignedAdmin, "Admin ID");

    match.assignedAdmin = new mongoose.Types.ObjectId(
      filters.assignedAdmin
    );
  }

  if (filters.assignedAdminRole) {
    const allowedAdminRoles = [
      "collegeAdmin",
      "consultationAdmin",
    ];

    if (!allowedAdminRoles.includes(filters.assignedAdminRole)) {
      throw createError("Invalid admin role");
    }

    match.assignedAdminRole = filters.assignedAdminRole;
  }

  if (filters.status) {
    match.status = filters.status;
  }

  return match;
};

export const getLeadSummaryReport = async (filters = {}) => {
  const match = buildMatchFilter(filters);

  const report = await Lead.aggregate([
    { $match: match },
    {
      $group: {
        _id: "$status",
        totalLeads: { $sum: 1 },
      },
    },
    {
      $project: {
        _id: 0,
        status: "$_id",
        totalLeads: 1,
      },
    },
    { $sort: { status: 1 } },
  ]);

  const totalLeads = report.reduce(
    (total, item) => total + item.totalLeads,
    0
  );

  return {
    totalLeads,
    statusWise: report,
  };
};

export const getTelecallerPerformanceReport = async (
  filters = {}
) => {
  const match = buildMatchFilter(filters);

  if (!filters.assignedTelecaller) {
    match.assignedTelecaller = { $ne: null };
  }

  return Lead.aggregate([
    { $match: match },
    {
      $group: {
        _id: "$assignedTelecaller",

        totalLeads: { $sum: 1 },

        totalCalls: {
          $sum: {
            $cond: [
              { $ne: ["$callStatus", "not_called"] },
              1,
              0,
            ],
          },
        },

        connectedCalls: {
          $sum: {
            $cond: [
              { $eq: ["$callStatus", "connected"] },
              1,
              0,
            ],
          },
        },

        notConnectedCalls: {
          $sum: {
            $cond: [
              { $eq: ["$callStatus", "not_connected"] },
              1,
              0,
            ],
          },
        },

        interestedLeads: {
          $sum: {
            $cond: [
              { $eq: ["$status", "interested"] },
              1,
              0,
            ],
          },
        },

        followUpLeads: {
          $sum: {
            $cond: [
              { $eq: ["$status", "follow_up"] },
              1,
              0,
            ],
          },
        },

        acceptedLeads: {
          $sum: {
            $cond: [
              { $eq: ["$status", "accepted"] },
              1,
              0,
            ],
          },
        },

        rejectedLeads: {
          $sum: {
            $cond: [
              { $eq: ["$status", "rejected"] },
              1,
              0,
            ],
          },
        },

        convertedLeads: {
          $sum: {
            $cond: [
              { $eq: ["$status", "converted"] },
              1,
              0,
            ],
          },
        },

        totalFollowUps: {
          $sum: { $size: { $ifNull: ["$followUps", []] } },
        },
      },
    },
    {
      $lookup: {
        from: "users",
        localField: "_id",
        foreignField: "_id",
        as: "telecaller",
      },
    },
    {
      $unwind: {
        path: "$telecaller",
        preserveNullAndEmptyArrays: true,
      },
    },
    {
      $project: {
        _id: 0,
        telecallerId: "$_id",
        telecallerName: "$telecaller.fullName",
        telecallerMobile: "$telecaller.mobileNumber",
        totalLeads: 1,
        totalCalls: 1,
        connectedCalls: 1,
        notConnectedCalls: 1,
        totalFollowUps: 1,
        interestedLeads: 1,
        followUpLeads: 1,
        acceptedLeads: 1,
        rejectedLeads: 1,
        convertedLeads: 1,
      },
    },
    { $sort: { totalLeads: -1 } },
  ]);
};

export const getCollegeLeadReport = async (filters = {}) => {
  const match = {
    ...buildMatchFilter(filters),
    assignedAdminRole: "collegeAdmin",
  };

  return Lead.aggregate([
    { $match: match },
    { $unwind: "$interestedColleges" },
    {
      $group: {
        _id: "$interestedColleges",
        totalLeads: { $sum: 1 },

        acceptedLeads: {
          $sum: {
            $cond: [
              { $eq: ["$status", "accepted"] },
              1,
              0,
            ],
          },
        },

        rejectedLeads: {
          $sum: {
            $cond: [
              { $eq: ["$status", "rejected"] },
              1,
              0,
            ],
          },
        },

        pendingLeads: {
          $sum: {
            $cond: [
              {
                $in: [
                  "$status",
                  ["shared", "under_review", "re_requested"],
                ],
              },
              1,
              0,
            ],
          },
        },
      },
    },
    {
      $lookup: {
        from: "colleges",
        localField: "_id",
        foreignField: "_id",
        as: "college",
      },
    },
    {
      $unwind: {
        path: "$college",
        preserveNullAndEmptyArrays: false,
      },
    },
    {
      $project: {
        _id: 0,
        collegeId: "$_id",
        collegeName: "$college.collegeName",
        totalLeads: 1,
        acceptedLeads: 1,
        rejectedLeads: 1,
        pendingLeads: 1,
      },
    },
    { $sort: { totalLeads: -1 } },
  ]);
};

export const getConsultationLeadReport = async (
  filters = {}
) => {
  const match = {
    ...buildMatchFilter(filters),
    assignedAdminRole: "consultationAdmin",
    assignedAdmin: { $ne: null },
  };

  return Lead.aggregate([
    { $match: match },
    {
      $group: {
        _id: "$assignedAdmin",
        totalLeads: { $sum: 1 },

        acceptedLeads: {
          $sum: {
            $cond: [
              { $eq: ["$status", "accepted"] },
              1,
              0,
            ],
          },
        },

        rejectedLeads: {
          $sum: {
            $cond: [
              { $eq: ["$status", "rejected"] },
              1,
              0,
            ],
          },
        },

        pendingLeads: {
          $sum: {
            $cond: [
              {
                $in: [
                  "$status",
                  ["shared", "under_review", "re_requested"],
                ],
              },
              1,
              0,
            ],
          },
        },
      },
    },
    {
      $lookup: {
        from: "users",
        localField: "_id",
        foreignField: "_id",
        as: "consultationAdmin",
      },
    },
    {
      $unwind: {
        path: "$consultationAdmin",
        preserveNullAndEmptyArrays: true,
      },
    },
    {
      $project: {
        _id: 0,
        adminId: "$_id",
        adminName: "$consultationAdmin.fullName",
        adminMobile: "$consultationAdmin.mobileNumber",
        totalLeads: 1,
        acceptedLeads: 1,
        rejectedLeads: 1,
        pendingLeads: 1,
      },
    },
    { $sort: { totalLeads: -1 } },
  ]);
};

export const getLeadConversionReport = async (filters = {}) => {
  const match = buildMatchFilter(filters);

  const result = await Lead.aggregate([
    { $match: match },
    {
      $group: {
        _id: null,
        totalLeads: { $sum: 1 },

        acceptedLeads: {
          $sum: {
            $cond: [
              { $eq: ["$status", "accepted"] },
              1,
              0,
            ],
          },
        },

        convertedLeads: {
          $sum: {
            $cond: [
              { $eq: ["$status", "converted"] },
              1,
              0,
            ],
          },
        },

        rejectedLeads: {
          $sum: {
            $cond: [
              { $eq: ["$status", "rejected"] },
              1,
              0,
            ],
          },
        },
      },
    },
    {
      $project: {
        _id: 0,
        totalLeads: 1,
        acceptedLeads: 1,
        convertedLeads: 1,
        rejectedLeads: 1,

        conversionPercentage: {
          $cond: [
            { $gt: ["$totalLeads", 0] },
            {
              $multiply: [
                {
                  $divide: [
                    "$convertedLeads",
                    "$totalLeads",
                  ],
                },
                100,
              ],
            },
            0,
          ],
        },
      },
    },
  ]);

  return (
    result[0] || {
      totalLeads: 0,
      acceptedLeads: 0,
      convertedLeads: 0,
      rejectedLeads: 0,
      conversionPercentage: 0,
    }
  );
};
