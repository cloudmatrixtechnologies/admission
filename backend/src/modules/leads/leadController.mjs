
export const getLeadsController = async (req, res, next) => {
  try {
    const filters = {};

    if (req.query.status) {
      filters.status = req.query.status;
    }

    if (req.query.interestedCollege) {
      filters.interestedCollege = req.query.interestedCollege;
    }

    if (req.user.role === "manager_admin") {
      if (req.query.assignedTelecaller) {
        filters.assignedTelecaller = req.query.assignedTelecaller;
      }

      if (req.query.assignedAdmin) {
        filters.assignedAdmin = req.query.assignedAdmin;
      }

      if (req.query.assignedAdminRole) {
        filters.assignedAdminRole = req.query.assignedAdminRole;
      }
    }

    const leads = await getLeads(
      filters,
      req.user.id,
      req.user.role
    );

    return res.status(200).json({
      success: true,
      count: leads.length,
      leads,
    });
  } catch (error) {
    next(error);
  }
};
