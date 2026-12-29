
import {
  getTelecallerDashboard,
  getTelecallerAssignedLeads,
  getTelecallerFollowUps,
  getTelecallerColleges,
  getTelecallerLeadDetails,
  updateTelecallerCallStatus,
  createTelecallerFollowUp,
  updateTelecallerFollowUp,
} from "./telecallerService.mjs";

// Dashboard
// Get telecaller dashboard.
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

// Assigned leads with search and pagination
export const getTelecallerAssignedLeadsController = async (
  req,
  res,
  next
) => {
  try {
    const filters = {
      callStatus: req.query.callStatus,
      collegeId: req.query.collegeId,
      search: req.query.search,
      page: req.query.page,
      limit: req.query.limit,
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

// Get single assigned lead details.
export const getTelecallerLeadDetailsController = async (
  req,
  res,
  next
) => {
  try {
    const data = await getTelecallerLeadDetails(
      req.user.id,
      req.params.leadId
    );

    return res.status(200).json({
      success: true,
      message: "Lead details fetched successfully.",
      data,
    });
  } catch (error) {
    next(error);
  }
};

// Update telecaller call status.
export const updateTelecallerCallStatusController = async (
  req,
  res,
  next
) => {
  try {
    const data = await updateTelecallerCallStatus(
      req.user.id,
      req.params.leadId,
      req.body
    );

    return res.status(200).json({
      success: true,
      message: "Call status updated successfully.",
      data,
    });
  } catch (error) {
    next(error);
  }
};

// Create telecaller follow-up.
export const createTelecallerFollowUpController = async (
  req,
  res,
  next
) => {
  try {
    const data = await createTelecallerFollowUp(
      req.user.id,
      req.params.leadId,
      req.body
    );

    return res.status(201).json({
      success: true,
      message: "Follow-up created successfully.",
      data,
    });
  } catch (error) {
    next(error);
  }
};

// Update telecaller follow-up.
export const updateTelecallerFollowUpController = async (
  req,
  res,
  next
) => {
  try {
    const data = await updateTelecallerFollowUp(
      req.user.id,
      req.params.leadId,
      req.params.followUpId,
      req.body
    );

    return res.status(200).json({
      success: true,
      message: "Follow-up updated successfully.",
      data,
    });
  } catch (error) {
    next(error);
  }
};
