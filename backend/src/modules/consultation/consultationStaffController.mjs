
import {
    createConsultationStaff,
    getConsultationStaff,
    updateConsultationStaff,
    deleteConsultationStaff,
    activateConsultationStaff,
} from "./consultationStaffService.mjs";

// Create Consultation Staff.
export const createConsultationStaffController = async (req, res) => {
    try {
        const staff = await createConsultationStaff(
            req.user.id,
            req.body
        );

        return res.status(201).json({
            success: true,
            message: "Consultation Staff created successfully.",
            data: staff,
        });
    } catch (error) {
        console.error("Create consultation staff error:", error);

        return res.status(error.statusCode || 500).json({
            success: false,
            message: error.message || "Failed to create Consultation Staff.",
        });
    }
};

// Get Consultation Staff list.
export const getConsultationStaffController = async (req, res) => {
    try {
        const staffList = await getConsultationStaff(req.user.id);

        return res.status(200).json({
            success: true,
            message: "Consultation Staff fetched successfully.",
            data: staffList,
        });
    } catch (error) {
        console.error("Get consultation staff error:", error);

        return res.status(error.statusCode || 500).json({
            success: false,
            message: error.message || "Failed to fetch Consultation Staff.",
        });
    }
};

// Update Consultation Staff.
export const updateConsultationStaffController = async (req, res) => {
    try {
        const updatedStaff = await updateConsultationStaff(
            req.user.id,
            req.params.staffId,
            req.body
        );

        return res.status(200).json({
            success: true,
            message: "Consultation Staff updated successfully.",
            data: updatedStaff,
        });
    } catch (error) {
        console.error("Update consultation staff error:", error);

        return res.status(error.statusCode || 500).json({
            success: false,
            message: error.message || "Failed to update Consultation Staff.",
        });
    }
};

// Delete Consultation Staff.
export const deleteConsultationStaffController = async (req, res) => {
    try {
        await deleteConsultationStaff(
            req.user.id,
            req.params.staffId
        );

        return res.status(200).json({
            success: true,
            message: "Consultation Staff deleted successfully.",
        });
    } catch (error) {
        console.error("Delete consultation staff error:", error);

        return res.status(error.statusCode || 500).json({
            success: false,
            message: error.message || "Failed to delete Consultation Staff.",
        });
    }
};

// Activate Consultation Staff account.
export const activateConsultationStaffController = async (req, res) => {
    try {
        const staff = await activateConsultationStaff(
            req.body.mobileNumber,
            req.body.mobileCountry,
            req.body.verificationToken
        );

        return res.status(200).json({
            success: true,
            message: "Consultation Staff account activated successfully.",
            data: staff,
        });
    } catch (error) {
        console.error("Activate consultation staff error:", error);

        return res.status(error.statusCode || 500).json({
            success: false,
            message: error.message || "Failed to activate Consultation Staff.",
        });
    }
};
