
import updateFollowUpActivity from "./updateFollowUpActivityService.mjs";

const updateFollowUpActivityController = async (req, res, next) => {
  try {
    const result = await updateFollowUpActivity(
      req.params.leadId,
      req.params.followUpId,
      req.user.id,
      req.body
    );

    if (!result) {
      return res.status(404).json({
        success: false,
        message: "Lead or follow-up not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Follow-up updated successfully",
      data: result,
    });
  } catch (error) {
    return next(error);
  }
};

export {
  updateFollowUpActivityController,
};
