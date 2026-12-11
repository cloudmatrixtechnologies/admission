
import mongoose from "mongoose";

import Lead from "../leads/leadModel.mjs";

const getCallActivity = async (filters = {}) => {
  const matchFilters = {
    isActive: true,
  };

  if (filters.telecallerId) {
    if (!mongoose.isValidObjectId(filters.telecallerId)) {
      throw Object.assign(new Error("Invalid Telecaller ID"), {
        statusCode: 400,
      });
    }

    matchFilters.assignedTelecaller = new mongoose.Types.ObjectId(
      filters.telecallerId
    );
  }

  const callLogs = await Lead.aggregate([
    {
      $match: matchFilters,
    },
    {
      $unwind: "$callLogs",
    },
    {
      $sort: {
        "callLogs.calledAt": -1,
      },
    },
    {
      $project: {
        _id: 0,
        leadId: "$_id",
        assignedTelecaller: 1,
        outcome: "$callLogs.outcome",
        remarks: "$callLogs.remarks",
        calledAt: "$callLogs.calledAt",
        calledBy: "$callLogs.calledBy",
      },
    },
  ]);

  const summary = {
    totalCalls: callLogs.length,
    connectedCalls: 0,
    followUpCalls: 0,
    notInterestedCalls: 0,
    busyCalls: 0,
    noAnswerCalls: 0,
  };

  callLogs.forEach((callLog) => {
    if (callLog.outcome === "connected") {
      summary.connectedCalls += 1;
    } else if (callLog.outcome === "follow_up") {
      summary.followUpCalls += 1;
    } else if (callLog.outcome === "not_interested") {
      summary.notInterestedCalls += 1;
    } else if (callLog.outcome === "busy") {
      summary.busyCalls += 1;
    } else if (callLog.outcome === "no_answer") {
      summary.noAnswerCalls += 1;
    }
  });

  const filteredCallLogs = filters.outcome
    ? callLogs.filter(
        (callLog) => callLog.outcome === filters.outcome
      )
    : callLogs;

  return {
    summary,
    callLogs: filteredCallLogs,
    totalFilteredCalls: filteredCallLogs.length,
  };
};

export default getCallActivity;
