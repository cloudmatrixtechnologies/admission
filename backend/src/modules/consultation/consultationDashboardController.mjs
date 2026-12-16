
import {
    getConsultationDashboardStats,
} from "./consultationDashboardService.mjs";

export const getConsultationDashboardController = async (req, res) => {
    try {
        const dashboardStats = await getConsultationDashboardStats(
            req.user.id
        );

        return res.status(200).json({
            success: true,
            message: "Consultation dashboard fetched successfully.",
            data: dashboardStats,
        });
    } catch (error) {
        console.error("Get consultation dashboard error:", error);

        return res.status(error.statusCode || 500).json({
            success: false,
            message: error.message || "Failed to fetch consultation dashboard.",
        });
    }
};
