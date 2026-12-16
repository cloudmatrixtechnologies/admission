
<<<<<<< Updated upstream
import {
  getTelecallerDashboard,
  getTelecallerAssignedLeads,
  getTelecallerFollowUps,
  getTelecallerColleges,
} from "./telecallerService.mjs";

// Dashboard
=======
// Get telecaller dashboard.
>>>>>>> Stashed changes
export const getTelecallerDashboardController = async (
  req,
  res,
  next
) => {
  try {
    const data = await getTelecallerDashboard(req.user.id);

    return res.status(200).json({
      success: true,
      message: "Telecaller dashboard fetched successfully.",
      data,
    });
  } catch (error) {
    next(error);
  }
};

// Assigned leads
export const getTelecallerAssignedLeadsController = async (
  req,
  res,
  next
) => {
  try {
    const filters = {
      callStatus: req.query.callStatus,
      collegeId: req.query.collegeId,
    };

    const data = await getTelecallerAssignedLeads(
      req.user.id,
      filters
    );

    return res.status(200).json({
      success: true,
      message: "Assigned leads fetched successfully.",
      data,
    });
  } catch (error) {
    next(error);
  }
};

// Follow-ups
export const getTelecallerFollowUpsController = async (
  req,
  res,
  next
) => {
  try {
    const filters = {
      status: req.query.status,
      timeSlot: req.query.timeSlot,
    };

    const data = await getTelecallerFollowUps(
      req.user.id,
      filters
    );

    return res.status(200).json({
      success: true,
      message: "Follow-ups fetched successfully.",
      data,
    });
  } catch (error) {
    next(error);
  }
};

// Colleges
export const getTelecallerCollegesController = async (
  req,
  res,
  next
) => {
  try {
    const data = await getTelecallerColleges();

    return res.status(200).json({
      success: true,
      message: "Colleges fetched successfully.",
      data,
    });
  } catch (error) {
    next(error);
  }
};
