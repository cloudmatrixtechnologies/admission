
import getManagerDashboard from "./getManagerDashboardService.mjs";

const getManagerDashboardController = async (req, res, next) => {
  try {
    const result = await getManagerDashboard();

    return res.status(200).json({
      success: true,
      message: "Manager dashboard fetched successfully",
      data: result,
    });
  } catch (error) {
    return next(error);
  }
};

export {
  getManagerDashboardController,
};
