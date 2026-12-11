
import getAssignedLeads from "./getAssignedLeadsService.mjs";

const getAssignedLeadsController = async (req, res, next) => {
  try {
    const result = await getAssignedLeads();

    return res.status(200).json({
      success: true,
      message: "Assigned leads fetched successfully",
      data: result,
    });
  } catch (error) {
    return next(error);
  }
};

export {
  getAssignedLeadsController,
};
