
import getCallActivity from "./getCallActivityService.mjs";

const getCallActivityController = async (req, res, next) => {
  try {
    const filters = {
      telecallerId: req.query.telecallerId,
      outcome: req.query.outcome,
    };

    const result = await getCallActivity(filters);

    return res.status(200).json({
      success: true,
      message: "Call activity fetched successfully",
      data: result,
    });
  } catch (error) {
    return next(error);
  }
};

export {
  getCallActivityController,
};
