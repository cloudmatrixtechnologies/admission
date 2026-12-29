// reportService.mjs (top of file)
import mongoose from "mongoose";
import Lead from "../leads/leadModel.mjs";

const buildMatchFilter = (filters = {}) => {
  const match = {};

  if (filters.assignedTelecaller) {
    match.assignedTelecaller = new mongoose.Types.ObjectId(
      filters.assignedTelecaller
    );
  }

  if (filters.assignedAdmin) {
    match.assignedAdmin = new mongoose.Types.ObjectId(
      filters.assignedAdmin
    );
  }

  if (filters.assignedAdminRole) {
    match.assignedAdminRole = filters.assignedAdminRole;
  }

  if (filters.startDate || filters.endDate) {
    match.createdAt = {};

    if (filters.startDate) {
      match.createdAt.$gte = new Date(filters.startDate);
    }

    if (filters.endDate) {
      match.createdAt.$lte = new Date(filters.endDate);
    }
  }

  return match;
};

export const getLeadSummaryReport = async (filters = {}) => {
  return Lead.aggregate([
    { $match: buildMatchFilter(filters) },
    {
      $group: {
        _id: "$status",
        total: { $sum: 1 },
      },
    },
  ]);
};

export const getTelecallerPerformanceReport = async (filters = {}) => {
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
        interestedLeads: {
          $sum: { $cond: [{ $eq: ["$status", "interested"] }, 1, 0] },
        },
        followUpLeads: {
          $sum: { $cond: [{ $eq: ["$status", "follow_up"] }, 1, 0] },
        },
        acceptedLeads: {
          $sum: { $cond: [{ $eq: ["$status", "accepted"] }, 1, 0] },
        },
        rejectedLeads: {
          $sum: { $cond: [{ $eq: ["$status", "rejected"] }, 1, 0] },
        },
        convertedLeads: {
          $sum: { $cond: [{ $eq: ["$status", "converted"] }, 1, 0] },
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
    { $unwind: { path: "$telecaller", preserveNullAndEmptyArrays: true } },
    {
      $project: {
        _id: 0,
        telecallerId: "$_id",
        telecallerName: "$telecaller.fullName",
        telecallerMobile: "$telecaller.mobileNumber",
        totalLeads: 1,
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
  return Lead.aggregate([
    { $match: buildMatchFilter(filters) },
    { $unwind: "$interestedColleges" },
    {
      $group: {
        _id: "$interestedColleges",
        totalLeads: { $sum: 1 },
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
    { $unwind: { path: "$college", preserveNullAndEmptyArrays: true } },
    {
      $project: {
        _id: 0,
        collegeId: "$_id",
        collegeName: "$college.collegeName",
        totalLeads: 1,
      },
    },
    { $sort: { totalLeads: -1 } },
  ]);
};

export const getConsultationLeadReport = async (filters = {}) => {
  const match = {
    ...buildMatchFilter(filters),
    assignedAdminRole: "consultationAdmin",
  };

  return Lead.aggregate([
    { $match: match },
    {
      $group: {
        _id: "$assignedAdmin",
        totalLeads: { $sum: 1 },
        convertedLeads: {
          $sum: { $cond: [{ $eq: ["$status", "converted"] }, 1, 0] },
        },
      },
    },
    {
      $lookup: {
        from: "users",
        localField: "_id",
        foreignField: "_id",
        as: "admin",
      },
    },
    { $unwind: { path: "$admin", preserveNullAndEmptyArrays: true } },
    {
      $project: {
        _id: 0,
        adminId: "$_id",
        adminName: "$admin.fullName",
        totalLeads: 1,
        convertedLeads: 1,
      },
    },
    { $sort: { totalLeads: -1 } },
  ]);
};

export const getLeadConversionReport = async (filters = {}) => {
  return Lead.aggregate([
    { $match: buildMatchFilter(filters) },
    {
      $group: {
        _id: null,
        totalLeads: { $sum: 1 },
        convertedLeads: {
          $sum: { $cond: [{ $eq: ["$status", "converted"] }, 1, 0] },
        },
      },
    },
    {
      $project: {
        _id: 0,
        totalLeads: 1,
        convertedLeads: 1,
        nonConvertedLeads: {
          $subtract: ["$totalLeads", "$convertedLeads"],
        },
        conversionPercentage: {
          $cond: [
            { $gt: ["$totalLeads", 0] },
            {
              $multiply: [
                { $divide: ["$convertedLeads", "$totalLeads"] },
                100,
              ],
            },
            0,
          ],
        },
      },
    },
  ]);
};
export const getFollowUpResultsReport = async (filters = {}) => {
  const match = buildMatchFilter(filters);

  const pipeline = [
    { $match: match },
    { $unwind: "$followUps" },
  ];

  if (filters.status) {
    pipeline.push({
      $match: {
        "followUps.status": filters.status,
      },
    });
  }

  if (filters.search) {
    pipeline.push({
      $match: {
        "followUps.notes": {
          $regex: filters.search,
          $options: "i",
        },
      },
    });
  }

  pipeline.push(
    {
      $group: {
        _id: "$followUps.status",
        totalFollowUps: { $sum: 1 },
      },
    },
    {
      $project: {
        _id: 0,
        status: "$_id",
        totalFollowUps: 1,
      },
    },
    { $sort: { status: 1 } }
  );

  return Lead.aggregate(pipeline);
};