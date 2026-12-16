
import {
    getCollegeDashboardStats,
} from "./collegeDashboardService.mjs";

export async function getCollegeDashboardController(req, res, next) {
    try {
        const dashboardStats = await getCollegeDashboardStats(
            req.user.id
        );

        return res.status(200).json({
            success: true,
            message: "College dashboard statistics fetched successfully.",
            data: dashboardStats,
        });
    } catch (error) {
        return next(error);
    }
}
