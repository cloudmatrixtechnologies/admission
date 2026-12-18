
import {
  createCollegeStaff,
  getCollegeStaff,
  updateCollegeStaff,
  deleteCollegeStaff,
  activateCollegeStaff,
} from "./collegeStaffService.mjs";

export async function createCollegeStaffController(req, res, next) {
  try {
    const staff = await createCollegeStaff(
      req.user.id,
      req.params.collegeId,
      req.body
    );

    return res.status(201).json({
      success: true,
      message: "College staff account created successfully.",
      data: staff,
    });
  } catch (error) {
    return next(error);
  }
}

export async function getCollegeStaffController(req, res, next) {
  try {
    const staff = await getCollegeStaff(
      req.user.id,
      req.params.collegeId
    );

    return res.status(200).json({
      success: true,
      message: "College staff retrieved successfully.",
      data: staff,
    });
  } catch (error) {
    return next(error);
  }
}

export async function updateCollegeStaffController(req, res, next) {
  try {
    const staff = await updateCollegeStaff(
      req.user.id,
      req.params.collegeId,
      req.params.staffId,
      req.body
    );

    return res.status(200).json({
      success: true,
      message: "College staff updated successfully.",
      data: staff,
    });
  } catch (error) {
    return next(error);
  }
}

export async function deleteCollegeStaffController(req, res, next) {
  try {
    const result = await deleteCollegeStaff(
      req.user.id,
      req.params.collegeId,
      req.params.staffId
    );

    return res.status(200).json({
      success: true,
      message: result.message,
      data: result,
    });
  } catch (error) {
    return next(error);
  }
}

// Activate college staff after mobile OTP verification.
export async function activateCollegeStaffController(req, res, next) {
  try {
    const staff = await activateCollegeStaff(
      req.body.mobileNumber,
      req.body.mobileCountry,
      req.body.verificationToken
    );

    return res.status(200).json({
      success: true,
      message: "College staff account activated successfully.",
      data: staff,
    });
  } catch (error) {
    return next(error);
  }
}
