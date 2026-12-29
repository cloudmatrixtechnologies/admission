
import User from "../users/userModel.mjs";

export async function listAdminsController(req, res, next) {
  try {
    const {
      search = "",
      role,
      status,
      page = 1,
      limit = 10,
    } = req.query;

    const adminRoles = [
      "superAdmin",
      "managerAdmin",
      "telecaller",
      "collegeAdmin",
      "consultationAdmin",
    ];

    const filter = {
      role: role ? { $in: [role] } : { $in: adminRoles },
    };

    if (role && !adminRoles.includes(role)) {
      return res.status(400).json({
        success: false,
        message: "Invalid admin role.",
      });
    }

    if (status) {
      if (!["active", "blocked"].includes(status)) {
        return res.status(400).json({
          success: false,
          message: "Invalid status.",
        });
      }
      filter.status = status;
    }

    if (search.trim()) {
      filter.$or = [
        { fullName: { $regex: search.trim(), $options: "i" } },
        { mobileNumber: { $regex: search.trim(), $options: "i" } },
      ];
    }

    const pageNumber = Math.max(1, Number(page) || 1);
    const limitNumber = Math.min(100, Math.max(1, Number(limit) || 10));
    const skip = (pageNumber - 1) * limitNumber;

    const [admins, total] = await Promise.all([
      User.find(filter)
        .select(
          "fullName mobileNumber role college status permissions createdBy createdAt"
        )
        .populate("college", "collegeName")
        .populate("createdBy", "fullName mobileNumber role")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNumber)
        .lean(),

      User.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      message: "Admin accounts retrieved successfully.",
      count: admins.length,
      pagination: {
        total,
        page: pageNumber,
        limit: limitNumber,
        totalPages: Math.ceil(total / limitNumber),
      },
      admins,
    });
  } catch (error) {
    return next(error);
  }
}
