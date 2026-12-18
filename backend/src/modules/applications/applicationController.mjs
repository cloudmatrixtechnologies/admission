
import {
  createApplication,
  getAllApplications,
  getMyApplications,
  getApplicationById,
  updateApplicationStatus,
  getCollegeApplications,
} from "./applicationService.mjs";

// Create Application
export const createApplicationController = async (req, res, next) => {
  try {
    const application = await createApplication(
      req.body,
      req.user
    );

    return res.status(201).json({
      success: true,
      message: "Application created successfully.",
      data: application,
    });
  } catch (error) {
    return next(error);
  }
};

// Get All Applications - Super Admin
export const getAllApplicationsController = async (req, res, next) => {
  try {
    const applications = await getAllApplications(req.query);

    return res.status(200).json({
      success: true,
      count: applications.length,
      data: applications,
    });
  } catch (error) {
    return next(error);
  }
};

// Get My Applications - Parent / Student
export const getMyApplicationsController = async (req, res, next) => {
  try {
    const applications = await getMyApplications(req.user);

    return res.status(200).json({
      success: true,
      count: applications.length,
      data: applications,
    });
  } catch (error) {
    return next(error);
  }
};

// Get Application By ID
export const getApplicationByIdController = async (req, res, next) => {
  try {
    const application = await getApplicationById(
      req.params.applicationId,
      req.user
    );

    return res.status(200).json({
      success: true,
      data: application,
    });
  } catch (error) {
    return next(error);
  }
};

// Update Application Status
export const updateApplicationStatusController = async (
  req,
  res,
  next
) => {
  try {
    const application = await updateApplicationStatus(
      req.params.applicationId,
      req.body,
      req.user
    );

    return res.status(200).json({
      success: true,
      message: "Application status updated successfully.",
      data: application,
    });
  } catch (error) {
    return next(error);
  }
};

// Get College Applications
export const getCollegeApplicationsController = async (
  req,
  res,
  next
) => {
  try {
    const applications = await getCollegeApplications(
      req.params.collegeId,
      req.user
    );

    return res.status(200).json({
      success: true,
      count: applications.length,
      data: applications,
    });
  } catch (error) {
    return next(error);
  }
};
