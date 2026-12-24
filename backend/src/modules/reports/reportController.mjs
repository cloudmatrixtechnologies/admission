
import mongoose from "mongoose";

import {
  getLeadSummaryReport,
  getTelecallerPerformanceReport,
  getCollegeLeadReport,
  getConsultationLeadReport,
  getLeadConversionReport,
  getFollowUpResultsReport,
} from "./reportService.mjs";

const createError = (message, statusCode = 400) =>
  Object.assign(new Error(message), { statusCode });

const validateReportFilters = (query) => {
  const { startDate, endDate } = query;

  if (startDate && !Number.isFinite(Date.parse(startDate))) {
    throw createError("Invalid start date");
  }

  if (endDate && !Number.isFinite(Date.parse(endDate))) {
    throw createError("Invalid end date");
  }

  if (
    startDate &&
    endDate &&
    new Date(startDate) > new Date(endDate)
  ) {
    throw createError("Start date cannot be after end date");
  }

  const idFields = [
    ["assignedTelecaller", "Telecaller ID"],
    ["assignedAdmin", "Admin ID"],
  ];

  for (const [field, label] of idFields) {
    if (
      query[field] &&
      !mongoose.isValidObjectId(query[field])
    ) {
      throw createError(`Invalid ${label}`);
    }
  }

  const allowedAdminRoles = [
    "collegeAdmin",
    "consultationAdmin",
  ];

  if (
    query.assignedAdminRole &&
    !allowedAdminRoles.includes(query.assignedAdminRole)
  ) {
    throw createError("Invalid admin role");
  }
};

const getReportFilters = (query, user) => {
  const filters = {
    startDate: query.startDate,
    endDate: query.endDate,
  };

  if (["superAdmin", "managerAdmin"].includes(user.role)) {
    if (query.assignedTelecaller) {
      filters.assignedTelecaller = query.assignedTelecaller;
    }

    if (query.assignedAdmin) {
      filters.assignedAdmin = query.assignedAdmin;
    }

    if (query.assignedAdminRole) {
      filters.assignedAdminRole = query.assignedAdminRole;
    }
  } else if (user.role === "telecaller") {
    filters.assignedTelecaller = user.id;
  } else if (
    ["collegeAdmin", "consultationAdmin"].includes(user.role)
  ) {
    filters.assignedAdmin = user.id;
    filters.assignedAdminRole = user.role;
  }

  return filters;
};

const handleReportRequest = async (
  req,
  res,
  next,
  reportFunction
) => {
  try {
    validateReportFilters(req.query);

    const filters = getReportFilters(req.query, req.user);

    const report = await reportFunction(filters);

    return res.status(200).json({
      success: true,
      report,
      ...(Array.isArray(report) ? { count: report.length } : {}),
    });
  } catch (error) {
    next(error);
  }
};

export const getLeadSummaryReportController = async (
  req,
  res,
  next
) => {
  return handleReportRequest(
    req,
    res,
    next,
    getLeadSummaryReport
  );
};

export const getTelecallerPerformanceReportController = async (
  req,
  res,
  next
) => {
  return handleReportRequest(
    req,
    res,
    next,
    getTelecallerPerformanceReport
  );
};

export const getCollegeLeadReportController = async (
  req,
  res,
  next
) => {
  return handleReportRequest(
    req,
    res,
    next,
    getCollegeLeadReport
  );
};

export const getConsultationLeadReportController = async (
  req,
  res,
  next
) => {
  return handleReportRequest(
    req,
    res,
    next,
    getConsultationLeadReport
  );
};

export const getLeadConversionReportController = async (
  req,
  res,
  next
) => {
  return handleReportRequest(
    req,
    res,
    next,
    getLeadConversionReport
  );
};
export const getFollowUpResultsReportController = async (
  req,
  res,
  next
) => {
  return handleReportRequest(
    req,
    res,
    next,
    (filters) =>
      getFollowUpResultsReport({
        ...filters,
        status: req.query.status,
        search: req.query.search,
      })
  );
};