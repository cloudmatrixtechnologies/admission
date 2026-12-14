
import getUnassignedLeads from "./getUnassignedLeadsService.mjs";

const getUnassignedLeadsController = async (req, res, next) => {
  try {
    const result = await getUnassignedLeads();

    return res.status(200).json({
      success: true,
      message: "Unassigned leads fetched successfully",
      data: result,
    });
  } catch (error) {
    return next(error);
  }
};

export {
  getUnassignedLeadsController,
};
