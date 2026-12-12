
import {
  getTelecallerDashboard,
  getTelecallerAssignedLeads,
  getTelecallerFollowUps,
  getTelecallerColleges,
} from "./telecallerService.mjs";

// Get telecaller dashboard.
export const getTelecallerDashboardController = async (
  req,
  res,
  next
) => {
  try {
    const dashboardData = await getTelecallerDashboard(
      req.user.id
    );

    return res.status(200).json({
      success: true,
      message: "Telecaller dashboard retrieved successfully",
      data: dashboardData,
    });
  } catch (error) {
    next(error);
  }
};

// Get assigned leads with student and parent details.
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

    const leadsData = await getTelecallerAssignedLeads(
      req.user.id,
      filters
    );

    return res.status(200).json({
      success: true,
      message: "Assigned leads retrieved successfully",
      data: leadsData,
    });
  } catch (error) {
    next(error);
  }
};

// Get telecaller follow-ups.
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

    const followUpsData = await getTelecallerFollowUps(
      req.user.id,
      filters
    );

    return res.status(200).json({
      success: true,
      message: "Telecaller follow-ups retrieved successfully",
      data: followUpsData,
    });
  } catch (error) {
    next(error);
  }
};

// Get existing colleges for telecaller filter.
export const getTelecallerCollegesController = async (
  req,
  res,
  next
) => {
  try {
    const collegesData = await getTelecallerColleges();

    return res.status(200).json({
      success: true,
      message: "Colleges retrieved successfully",
      data: collegesData,
    });
  } catch (error) {
    next(error);
  }
};
