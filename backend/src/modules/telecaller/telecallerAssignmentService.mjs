
import mongoose from "mongoose";
import Lead from "../leads/leadModel.mjs";
import User from "../users/userModel.mjs";

const createError = (message, statusCode = 400) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

// Automatically distribute new leads among active telecallers.
export const assignNewLeadsToTelecallers = async () => {
  const telecallers = await User.find({
    role: "telecaller",
    status: "active",
  })
    .select("_id")
    .sort({ _id: 1 })
    .lean();

  if (telecallers.length === 0) {
    return {
      assignedLeads: 0,
      telecallers: 0,
      message: "No active telecallers available",
    };
  }

  const telecallerIds = telecallers.map(
    (telecaller) => telecaller._id
  );

  const session = await mongoose.startSession();

  let assignedCount = 0;

  try {
    await session.withTransaction(async () => {
      assignedCount = 0;

      const newLeads = await Lead.find({
        status: "new",
        assignedTelecaller: null,
        isActive: true,
      })
        .select("_id createdAt")
        .sort({ createdAt: 1, _id: 1 })
        .session(session)
        .lean();

      if (newLeads.length === 0) {
        return;
      }

      const existingAssignments = await Lead.aggregate([
        {
          $match: {
            assignedTelecaller: {
              $in: telecallerIds,
            },
            isActive: true,
          },
        },
        {
          $group: {
            _id: "$assignedTelecaller",
            total: {
              $sum: 1,
            },
          },
        },
      ]).session(session);

      const assignmentCounts = new Map(
        telecallerIds.map((telecallerId) => [
          telecallerId.toString(),
          0,
        ])
      );

      for (const assignment of existingAssignments) {
        assignmentCounts.set(
          assignment._id.toString(),
          assignment.total
        );
      }

      for (const lead of newLeads) {
        let selectedTelecallerId = null;
        let lowestLeadCount = Infinity;

        for (const telecallerId of telecallerIds) {
          const currentCount =
            assignmentCounts.get(
              telecallerId.toString()
            ) || 0;

          if (currentCount < lowestLeadCount) {
            lowestLeadCount = currentCount;
            selectedTelecallerId = telecallerId;
          }
        }

        if (!selectedTelecallerId) {
          continue;
        }

        const result = await Lead.updateOne(
          {
            _id: lead._id,
            status: "new",
            assignedTelecaller: null,
            isActive: true,
          },
          {
            $set: {
              assignedTelecaller: selectedTelecallerId,
              assignedBy: null,
              assignedAt: new Date(),
              status: "assigned",
            },
            $push: {
              history: {
                action: "Automatically assigned to telecaller",
                previousStatus: "new",
                newStatus: "assigned",
                remarks: "Daily automatic lead assignment",
                performedBy: null,
                performedByType: "system",
              },
            },
          },
          { session }
        );

        if (result.modifiedCount === 1) {
          assignedCount += 1;

          assignmentCounts.set(
            selectedTelecallerId.toString(),
            lowestLeadCount + 1
          );
        }
      }
    });

    return {
      assignedLeads: assignedCount,
      telecallers: telecallers.length,
      message: "Daily lead assignment completed",
    };
  } catch (error) {
    throw createError(
      `Automatic lead assignment failed: ${error.message}`,
      500
    );
  } finally {
    await session.endSession();
  }
};
