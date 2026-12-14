
import bulkAssignLeads from "./bulkAssignLeadsService.mjs";

const bulkAssignLeadsController = async (req, res, next) => {
  try {
    const { leadIds, telecallerId } = req.body;

    const result = await bulkAssignLeads(
      leadIds,
      telecallerId,
      req.user.id
    );

    return res.status(200).json({
      success: true,
      message: "Leads assigned to telecaller successfully",
      data: result,
    });
  } catch (error) {
    return next(error);
  }
};

export {
  bulkAssignLeadsController,
};
