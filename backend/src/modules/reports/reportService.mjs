
export const getTelecallerPerformanceReport = async (
  filters = {}
) => {
  const match = buildMatchFilter(filters);

  if (!filters.assignedTelecaller) {
    match.assignedTelecaller = { $ne: null };
  }

  const [leadReports, callReports] = await Promise.all([
    Lead.aggregate([
      { $match: match },
      {
        $group: {
          _id: "$assignedTelecaller",

          totalLeads: { $sum: 1 },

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
            $sum: {
              $size: {
                $ifNull: ["$followUps", []],
              },
            },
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
          totalFollowUps: 1,
          interestedLeads: 1,
          followUpLeads: 1,
          acceptedLeads: 1,
          rejectedLeads: 1,
          convertedLeads: 1,
        },
      },
    ]),

    Lead.aggregate([
      { $match: match },
      { $unwind: "$callLogs" },
      {
        $group: {
          _id: "$assignedTelecaller",

          totalCalls: {
            $sum: 1,
          },

          connectedCalls: {
            $sum: {
              $cond: [
                { $eq: ["$callLogs.outcome", "connected"] },
                1,
                0,
              ],
            },
          },

          followUpCalls: {
            $sum: {
              $cond: [
                { $eq: ["$callLogs.outcome", "follow_up"] },
                1,
                0,
              ],
            },
          },

          notInterestedCalls: {
            $sum: {
              $cond: [
                { $eq: ["$callLogs.outcome", "not_interested"] },
                1,
                0,
              ],
            },
          },

          busyCalls: {
            $sum: {
              $cond: [
                { $eq: ["$callLogs.outcome", "busy"] },
                1,
                0,
              ],
            },
          },

          noAnswerCalls: {
            $sum: {
              $cond: [
                { $eq: ["$callLogs.outcome", "no_answer"] },
                1,
                0,
              ],
            },
          },
        },
      },
    ]),
  ]);

  const callReportMap = new Map(
    callReports.map((callReport) => [
      String(callReport._id),
      callReport,
    ])
  );

  return leadReports.map((leadReport) => {
    const callReport = callReportMap.get(
      String(leadReport.telecallerId)
    );

    return {
      ...leadReport,
      totalCalls: callReport?.totalCalls || 0,
      connectedCalls: callReport?.connectedCalls || 0,
      notConnectedCalls:
        (callReport?.busyCalls || 0) +
        (callReport?.noAnswerCalls || 0),
      followUpCalls: callReport?.followUpCalls || 0,
      notInterestedCalls:
        callReport?.notInterestedCalls || 0,
      busyCalls: callReport?.busyCalls || 0,
      noAnswerCalls: callReport?.noAnswerCalls || 0,
    };
  }).sort((firstReport, secondReport) =>
    secondReport.totalLeads - firstReport.totalLeads
  );
};
