
import {
  createLead,
  getLeads,
  getLeadById,
  assignLeadToTelecaller,
  shareLeadWithAdmin,
  updateLeadCallStatus,
  addLeadFollowUp,
  updateLeadFollowUpStatus,
  reviewLead,
  getTelecallerCallHistory,
} from "./leadService.mjs";

export const createLeadController = async (req, res, next) => {
  try {
    const lead = await createLead(
  req.body,
  req.user.id,
  req.user.role
);

    if (!lead) {
      return res.status(404).json({
        success: false,
        message: "Student not found or access denied",
      });
    }

    return res.status(201).json({
      success: true,
      message: "Lead created successfully",
      data: lead,
    });
  } catch (error) {
    next(error);
  }
};

// Get leads with search and pagination.
export const getLeadsController = async (req, res, next) => {
  try {
    const filters = {
      status: req.query.status,
      source: req.query.source,
      interestedCollege: req.query.interestedCollege,
      assignedTelecaller: req.query.assignedTelecaller,
      assignedAdmin: req.query.assignedAdmin,
      assignedAdminRole: req.query.assignedAdminRole,
      search: req.query.search,
      page: req.query.page,
      limit: req.query.limit,
    };

    const data = await getLeads(
      filters,
      req.user.id,
      req.user.role
    );

    return res.status(200).json({
      success: true,
      message: "Leads fetched successfully.",
      data,
    });
  } catch (error) {
    next(error);
  }
};


export const getLeadByIdController = async (req, res, next) => {
  try {
    const lead = await getLeadById(
      req.params.leadId,
      req.user.id,
      req.user.role
    );

    if (!lead) {
      return res.status(404).json({
        success: false,
        message: "Lead not found or access denied",
      });
    }

    return res.status(200).json({
      success: true,
      data: lead,
    });
  } catch (error) {
    next(error);
  }
};

export const assignLeadController = async (req, res, next) => {
  try {
    const { telecallerId } = req.body;

    const lead = await assignLeadToTelecaller(
      req.params.leadId,
      telecallerId,
      req.user.id
    );

    if (!lead) {
      return res.status(404).json({
        success: false,
        message: "Lead or active telecaller not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Lead assigned to telecaller successfully",
      data: lead,
    });
  } catch (error) {
    next(error);
  }
};

export const shareLeadController = async (req, res, next) => {
  try {
    const { adminId, adminRole } = req.body;

    const lead = await shareLeadWithAdmin(
      req.params.leadId,
      adminId,
      adminRole,
      req.user.id
    );

    if (!lead) {
      return res.status(404).json({
        success: false,
        message: "Lead or active admin not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Lead shared with admin successfully",
      data: lead,
    });
  } catch (error) {
    next(error);
  }
};

export const updateLeadCallStatusController = async (
  req,
  res,
  next
) => {
  try {
    const { callStatus, remarks } = req.body;

    const lead = await updateLeadCallStatus(
      req.params.leadId,
      req.user.id,
      callStatus,
      remarks
    );

    if (!lead) {
      return res.status(404).json({
        success: false,
        message: "Assigned lead not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Lead call status updated successfully",
      data: lead,
    });
  } catch (error) {
    next(error);
  }
};

export const addLeadFollowUpController = async (
  req,
  res,
  next
) => {
  try {
    const lead = await addLeadFollowUp(
      req.params.leadId,
      req.user.id,
      req.body
    );

    if (!lead) {
      return res.status(404).json({
        success: false,
        message: "Assigned lead not found",
      });
    }

    return res.status(201).json({
      success: true,
      message: "Follow-up added successfully",
      data: lead,
    });
  } catch (error) {
    next(error);
  }
};

// Update follow-up status.
export const updateLeadFollowUpStatusController = async (
  req,
  res,
  next
) => {
  try {
    const { status } = req.body;

    const lead = await updateLeadFollowUpStatus(
      req.params.leadId,
      req.user.id,
      req.params.followUpId,
      status
    );

    if (!lead) {
      return res.status(404).json({
        success: false,
        message: "Lead or follow-up not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Follow-up status updated successfully",
      data: lead,
    });
  } catch (error) {
    next(error);
  }
};

export const reviewLeadController = async (req, res, next) => {
  try {
    const { decision, remarks } = req.body;

    const lead = await reviewLead(
      req.params.leadId,
      req.user.id,
      req.user.role,
      decision,
      remarks
    );

    if (!lead) {
      return res.status(404).json({
        success: false,
        message: "Assigned lead not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Lead reviewed successfully",
      data: lead,
    });
  } catch (error) {
    next(error);
  }
};

// Get telecaller call history with filters.
export const getTelecallerCallHistoryController = async (
  req,
  res,
  next
) => {
  try {
    const filters = {
      outcome: req.query.outcome,
      timeline: req.query.timeline,
    };

    const historyData = await getTelecallerCallHistory(
      req.user.id,
      filters
    );

    return res.status(200).json({
      success: true,
      message: "Telecaller call history retrieved successfully",
      data: historyData,
    });
  } catch (error) {
    next(error);
  }
};
