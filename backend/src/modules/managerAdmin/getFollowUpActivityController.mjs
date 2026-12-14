
import getFollowUpActivity from "./getFollowUpActivityService.mjs";

const getFollowUpActivityController = async (req, res, next) => {
  try {
    const filters = {
      telecallerId: req.query.telecallerId,
      status: req.query.status,
    };

    const result = await getFollowUpActivity(filters);

    return res.status(200).json({
      success: true,
      message: "Follow-up activity fetched successfully",
      data: result,
    });
  } catch (error) {
    return next(error);
  }
};

export {
  getFollowUpActivityController,
};
