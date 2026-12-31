import mongoose from "mongoose";
import bulkAssignLeads from "./bulkAssignLeadsService.mjs";

const ALLOWED_TARGET_ROLES = [
  "telecaller",
  "managerAdmin",
  "collegeAdmin",
  "consultationAdmin",
];

const bulkAssignLeadsController = async (req, res, next) => {
  try {
    const {
      leadIds,
      telecallerId,
      assigneeId,
      adminId,
      managerId,
      targetType,
      adminRole,
    } = req.body;

    const targetId = assigneeId || telecallerId || adminId || managerId;
    const resolvedRole = adminRole || targetType || "telecaller";

    if (!targetId || !mongoose.Types.ObjectId.isValid(targetId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid Assignee ID",
      });
    }

    if (!ALLOWED_TARGET_ROLES.includes(resolvedRole)) {
      return res.status(400).json({
        success: false,
        message: "Invalid target role",
      });
    }

    const result = await bulkAssignLeads(
      leadIds,
      targetId,
      req.user.id,
      resolvedRole
    );

    return res.status(200).json({
      success: true,
      message: "Leads assigned successfully",
      data: result,
    });
  } catch (error) {
    return next(error);
  }
};

export { bulkAssignLeadsController };