
import mongoose from "mongoose";
import bcrypt from "bcryptjs";

import User from "../users/userModel.mjs";
import Student from "../students/studentModel.mjs";
import Family from "../family/familyModel.mjs";

import {
    createOtp,
    verifyOtp,
    discardUndeliveredOtp,
} from "./otpService.mjs";

import { sendOtpSms } from "./smsService.mjs";

import {
    mobileChangeRequestSchema,
    mobileChangeVerifySchema,
    mobileChangeConfirmSchema,
} from "./mobileChangeSchema.mjs";

import { normalizeMobile } from "../../utils/normalizeMobile.mjs";

import { consumeVerificationGrant } from "./verificationGrantService.mjs";

import { revokeAllUserSessions } from "./sessionService.mjs";

// Request an OTP for the new registered login mobile number.
export async function requestMobileChangeOtp(req, res) {
    try {
        const result = mobileChangeRequestSchema.safeParse(req.body);

        if (!result.success) {
            return res.status(400).json({
                success: false,
                message: "Invalid mobile-number details.",
                errors: result.error.flatten(),
            });
        }

        const { mobileNumber, mobileCountry } = result.data;

        let mobile;

        try {
            mobile = normalizeMobile(
                mobileNumber,
                mobileCountry?.toUpperCase()
            );
        } catch {
            return res.status(400).json({
                success: false,
                message: "Invalid mobile number or country code.",
            });
        }

        if (mobile === req.user.mobileNumber) {
            return res.status(400).json({
                success: false,
                message: "The new mobile number must be different from your current number.",
            });
        }

        const existingUser = await User.exists({
            mobileNumber: mobile,
        });

        if (existingUser) {
            return res.status(409).json({
                success: false,
                message: "This mobile number is already registered.",
            });
        }

        const otpData = await createOtp(mobile, "mobileChange");

        try {
            await sendOtpSms(mobile, otpData.otpForDelivery);
        } catch (error) {
            try {
                await discardUndeliveredOtp({
                    otpRecordId: otpData.otpRecordId,
                    otpHash: otpData.otpHash,
                });
            } catch {
                // Do not expose internal errors or OTP details.
            }

            throw error;
        }

        return res.status(200).json({
            success: true,
            message: "If the mobile number is eligible, an OTP has been sent.",
            expiresAt: otpData.expiresAt,
        });
    } catch (error) {
        if (error.message === "OTP_RESEND_COOLDOWN") {
            return res.status(429).json({
                success: false,
                message: "Please wait before requesting another OTP.",
            });
        }

        if (
            typeof error.message === "string" &&
            error.message.startsWith("SMS_PROVIDER_")
        ) {
            return res.status(503).json({
                success: false,
                message: "OTP delivery is currently unavailable.",
            });
        }

        console.error("Mobile change OTP request failed:", error.message);

        return res.status(500).json({
            success: false,
            message: "Unable to request mobile verification. Please try again later.",
        });
    }
}

// Verify the OTP sent to the new mobile number.
export async function verifyMobileChangeOtp(req, res) {
    try {
        const result = mobileChangeVerifySchema.safeParse(req.body);

        if (!result.success) {
            return res.status(400).json({
                success: false,
                message: "Invalid mobile verification details.",
                errors: result.error.flatten(),
            });
        }

        const {
            mobileNumber,
            mobileCountry,
            otp,
        } = result.data;

        let mobile;

        try {
            mobile = normalizeMobile(
                mobileNumber,
                mobileCountry?.toUpperCase()
            );
        } catch {
            return res.status(400).json({
                success: false,
                message: "Invalid mobile number or country code.",
            });
        }

        if (mobile === req.user.mobileNumber) {
            return res.status(400).json({
                success: false,
                message: "The new mobile number must be different from your current number.",
            });
        }

        const existingUser = await User.exists({
            mobileNumber: mobile,
        });

        if (existingUser) {
            return res.status(409).json({
                success: false,
                message: "This mobile number is already registered.",
            });
        }

        const verification = await verifyOtp(
            mobile,
            "mobileChange",
            otp
        );

        if (!verification.verified) {
            return res.status(400).json({
                success: false,
                message: "Invalid or expired OTP. Please try again.",
            });
        }

        return res.status(200).json({
            success: true,
            message: "Mobile number verified successfully.",
            verificationToken: verification.verificationToken,
            expiresAt: verification.expiresAt,
        });
    } catch (error) {
        console.error("Mobile change OTP verification failed:", error.message);

        return res.status(500).json({
            success: false,
            message: "Unable to verify mobile number. Please try again later.",
        });
    }
}

// Confirm the registered login mobile-number change.
export async function confirmMobileChange(req, res) {
    let mongoSession;

    try {
        const result = mobileChangeConfirmSchema.safeParse(req.body);

        if (!result.success) {
            return res.status(400).json({
                success: false,
                message: "Invalid mobile-change confirmation details.",
                errors: result.error.flatten(),
            });
        }

        const {
            mobileNumber,
            mobileCountry,
            verificationToken,
            currentPassword,
        } = result.data;

        let mobile;

        try {
            mobile = normalizeMobile(
                mobileNumber,
                mobileCountry?.toUpperCase()
            );
        } catch {
            return res.status(400).json({
                success: false,
                message: "Invalid mobile number or country code.",
            });
        }

        if (mobile === req.user.mobileNumber) {
            return res.status(400).json({
                success: false,
                message: "The new mobile number must be different from your current number.",
            });
        }

        mongoSession = await mongoose.startSession();

        let outcome = null;

        await mongoSession.withTransaction(async () => {
            const user = await User.findOne({
                _id: req.user.id,
                mobileNumber: req.user.mobileNumber,
                status: "active",
            })
                .select("+passwordHash")
                .session(mongoSession);

            if (!user) {
                outcome = "ACCOUNT_CHANGED";
                return;
            }

            const passwordMatches = await bcrypt.compare(
                currentPassword,
                user.passwordHash
            );

            if (!passwordMatches) {
                outcome = "INVALID_CURRENT_PASSWORD";
                return;
            }

            const existingUser = await User.findOne({
                mobileNumber: mobile,
                _id: { $ne: user._id },
            }).session(mongoSession);

            if (existingUser) {
                outcome = "MOBILE_ALREADY_REGISTERED";
                return;
            }

            await consumeVerificationGrant({
                mobile,
                purpose: "mobileChange",
                token: verificationToken,
                session: mongoSession,
            });

            const now = new Date();

            const updatedUser = await User.findOneAndUpdate(
                {
                    _id: user._id,
                    mobileNumber: user.mobileNumber,
                    passwordHash: user.passwordHash,
                    status: "active",
                },
                {
                    $set: {
                        mobileNumber: mobile,
                        mobileVerifiedAt: now,
                    },
                },
                {
                    returnDocument: "after",
                    runValidators: true,
                    session: mongoSession,
                }
            );

            if (!updatedUser) {
                const error = new Error("MOBILE_CHANGE_CONCURRENT_UPDATE");
                error.code = "MOBILE_CHANGE_CONCURRENT_UPDATE";
                throw error;
            }

            // Find every active Student profile belonging to this Parent.
            const students = await Student.find({
                parentUser: user._id,
                status: "active",
            })
                .select("parentRelationship")
                .session(mongoSession)
                .lean();

            // Collect unique Parent relationship roles.
            const relationships = [
                ...new Set(
                    students
                        .map((student) => student.parentRelationship)
                        .filter((relationship) =>
                            ["father", "mother", "guardian"].includes(relationship)
                        )
                ),
            ];

            // Synchronize all matching mobile fields in the shared Family record.
            if (relationships.length > 0) {
                const familyUpdate = {};

                for (const relationship of relationships) {
                    familyUpdate[`${relationship}.mobileNumber`] = mobile;
                }

                await Family.updateOne(
                    {
                        parentUser: user._id,
                    },
                    {
                        $set: familyUpdate,
                    },
                    {
                        session: mongoSession,
                        runValidators: true,
                    }
                );
            }

            // Revoke every session belonging to this Parent.
            await revokeAllUserSessions(
                user._id,
                mongoSession
            );

            outcome = "SUCCESS";
        });

        if (outcome === "INVALID_CURRENT_PASSWORD") {
            return res.status(401).json({
                success: false,
                message: "Current password is incorrect.",
            });
        }

        if (outcome === "MOBILE_ALREADY_REGISTERED") {
            return res.status(409).json({
                success: false,
                message: "This mobile number is already registered.",
            });
        }

        if (outcome === "ACCOUNT_CHANGED") {
            return res.status(409).json({
                success: false,
                message: "Your account details have changed. Please log in again.",
            });
        }

        if (outcome !== "SUCCESS") {
            return res.status(409).json({
                success: false,
                message: "Unable to complete the mobile-number change. Please try again.",
            });
        }

        // Clear both authentication cookies after successful confirmation.
        const isProduction = process.env.NODE_ENV === "production";

        res.clearCookie("token", {
            httpOnly: true,
            secure: isProduction,
            sameSite: "lax",
            path: "/",
        });

        res.clearCookie("refreshToken", {
            httpOnly: true,
            secure: isProduction,
            sameSite: "lax",
            path: "/api/auth/refresh",
        });

        return res.status(200).json({
            success: true,
            message: "Mobile number changed successfully. Please log in again.",
        });
    } catch (error) {
        if (error.message === "VERIFICATION_GRANT_INVALID_OR_EXPIRED") {
            return res.status(400).json({
                success: false,
                message: "Mobile verification has expired or is invalid. Please verify the new number again.",
            });
        }

        if (
            error.code === 11000 ||
            error.code === "MOBILE_CHANGE_CONCURRENT_UPDATE"
        ) {
            return res.status(409).json({
                success: false,
                message: "This mobile number could not be assigned. Please try again.",
            });
        }

        console.error("Mobile number change failed:", error.message);

        return res.status(500).json({
            success: false,
            message: "Unable to change mobile number. Please try again later.",
        });
    } finally {
        if (mongoSession) {
            await mongoSession.endSession();
        }
    }
}
