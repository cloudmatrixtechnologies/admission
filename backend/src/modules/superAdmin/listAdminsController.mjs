
import User from "../users/userModel.mjs";

export async function listAdminsController(req, res, next) {
  try {
    const adminRoles = [
      "superAdmin",
      "managerAdmin",
      "telecaller",
      "collegeAdmin",
      "consultationAdmin",
    ];

    const admins = await User.find({
      role: { $in: adminRoles },
    })
      .select(
        "fullName mobileNumber role college status permissions createdBy createdAt"
      )
      .populate("college", "collegeName")
      .populate("createdBy", "fullName mobileNumber role")
      .sort({ createdAt: -1 })
      .lean();

    return res.status(200).json({
      success: true,
      message: "Admin accounts retrieved successfully.",
      count: admins.length,
      admins,
    });
  } catch (error) {
    return next(error);
  }
}
