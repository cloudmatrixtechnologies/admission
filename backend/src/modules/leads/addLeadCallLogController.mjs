
import {
  addLeadCallLog,
} from "./leadService.mjs";

export const addLeadCallLogController = async (
  req,
  res,
  next
) => {
  try {
    const { outcome, remarks } = req.body;

    const lead = await addLeadCallLog(
      req.params.leadId,
      req.user.id,
      outcome,
      remarks
    );

    if (!lead) {
      return res.status(404).json({
        success: false,
        message: "Assigned lead not found",
      });
    }

    return res.status(201).json({
      success: true,
      message: "Call log added successfully",
      data: lead,
    });
  } catch (error) {
    next(error);
  }
};
