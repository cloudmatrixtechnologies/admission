

import {
  createCollege,
  getPublishedColleges,
  getCollegeById,
  getMyColleges,
  updateCollege,
  getPendingCollegeRequests,
  approveCollege,
  rejectCollege,
} from "./collegeService.mjs";

export const createCollegeController = async (req, res, next) => {
  try {
    const college = await createCollege(req.body, req.user.id);

    return res.status(201).json({
      success: true,
      message: "College submitted successfully. Waiting for approval.",
      data: college,
    });
  } catch (error) {
    next(error);
  }
};

export const getPublishedCollegesController = async (req, res, next) => {
  try {
    const colleges = await getPublishedColleges(req.query);

    return res.status(200).json({
      success: true,
      count: colleges.length,
      data: colleges,
    });
  } catch (error) {
    next(error);
  }
};

export const getCollegeByIdController = async (req, res, next) => {
  try {
    const college = await getCollegeById(req.params.collegeId);

    return res.status(200).json({
      success: true,
      data: college,
    });
  } catch (error) {
    next(error);
  }
};

export const getMyCollegesController = async (req, res, next) => {
  try {
    const colleges = await getMyColleges(req.user.id);

    return res.status(200).json({
      success: true,
      count: colleges.length,
      data: colleges,
    });
  } catch (error) {
    next(error);
  }
};

export const updateCollegeController = async (req, res, next) => {
  try {
    const college = await updateCollege(
      req.params.collegeId,
      req.user.id,
      req.body
    );

    return res.status(200).json({
      success: true,
      message: "College updated successfully.",
      data: college,
    });
  } catch (error) {
    next(error);
  }
};

export const getPendingCollegeRequestsController = async (
  req,
  res,
  next
) => {
  try {
    const colleges = await getPendingCollegeRequests();

    return res.status(200).json({
      success: true,
      count: colleges.length,
      data: colleges,
    });
  } catch (error) {
    next(error);
  }
};

export const approveCollegeController = async (req, res, next) => {
  try {
    const college = await approveCollege(
      req.params.collegeId,
      req.user.id
    );

    return res.status(200).json({
      success: true,
      message: "College approved successfully.",
      data: college,
    });
  } catch (error) {
    next(error);
  }
};

export const rejectCollegeController = async (req, res, next) => {
  try {
    const college = await rejectCollege(
      req.params.collegeId,
      req.user.id,
      req.body.rejectionReason
    );

    return res.status(200).json({
      success: true,
      message: "College rejected successfully.",
      data: college,
    });
  } catch (error) {
    next(error);
  }
};
