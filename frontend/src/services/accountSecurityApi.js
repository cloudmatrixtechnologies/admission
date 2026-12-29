import { request } from "./apiClient";

const ENDPOINTS = {
  sendMobileOtp: "/auth/change-mobile/send-otp",
  verifyMobileOtp: "/auth/change-mobile/verify",
  changePassword: "/auth/change-password",
};

function normalizeMobilePayload(payload = {}) {
  const countryCode = String(payload.countryCode || "IN").trim().toUpperCase();
  const mobileNumber = String(payload.newMobileNumber || "").replace(/\D/g, "");
  return {
    countryCode,
    newMobileNumber: mobileNumber,
    mobileCountry: countryCode,
    mobileNumber,
  };
}

export const accountSecurityApi = {
  async sendChangeMobileOtp({ countryCode, newMobileNumber }) {
    const normalized = normalizeMobilePayload({ countryCode, newMobileNumber });
    return request(ENDPOINTS.sendMobileOtp, {
      method: "POST",
      body: {
        countryCode: normalized.countryCode,
        newMobileNumber: normalized.newMobileNumber,
      },
    });
  },

  async verifyAndChangeMobile({ countryCode, newMobileNumber, otp, currentPassword }) {
    const normalized = normalizeMobilePayload({ countryCode, newMobileNumber });
    const res = await request(ENDPOINTS.verifyMobileOtp, {
      method: "POST",
      body: {
        countryCode: normalized.countryCode,
        newMobileNumber: normalized.newMobileNumber,
        otp: String(otp || "").trim(),
        ...(currentPassword ? { currentPassword } : {}),
      },
    });

    const updatedUser = res?.user || res?.data?.user || res?.data || res || {};
    return {
      mobileCountry:
        updatedUser.mobileCountry || updatedUser.countryCode || normalized.countryCode,
      mobileNumber:
        updatedUser.mobileNumber || updatedUser.mobile || normalized.mobileNumber,
    };
  },

  async changePassword({ currentPassword, newPassword, confirmPassword }) {
    return request(ENDPOINTS.changePassword, {
      method: "POST",
      body: {
        currentPassword,
        newPassword,
        confirmPassword,
      },
    });
  },
};