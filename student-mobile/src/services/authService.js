import {
  apiRequest,
  USE_MOCK_AUTH,
  saveAuthToken,
  saveAuthTokens,
  removeAuthToken,
} from './mobileApiClient';

export async function requestRegistrationOtp(mobileNumber, mobileCountry = 'IN') {
  if (USE_MOCK_AUTH) {
    await new Promise((r) => setTimeout(r, 350));
    return {
      success: true,
      message: 'Dev OTP sent (enter any 6 digits, e.g. 123456).',
    };
  }

  return apiRequest('/auth/otp/request', {
    method: 'POST',
    body: {
      mobileNumber: String(mobileNumber || '').trim(),
      mobileCountry: mobileCountry || 'IN',
      purpose: 'registration',
    },
  });
}

export async function verifyRegistrationOtp(mobileNumber, otp, mobileCountry = 'IN') {
  if (USE_MOCK_AUTH) {
    await new Promise((r) => setTimeout(r, 350));
    return {
      success: true,
      verificationToken: `dev_verify_${mobileNumber}_${Date.now()}`,
    };
  }

  const result = await apiRequest('/auth/otp/verify', {
    method: 'POST',
    body: {
      mobileNumber: String(mobileNumber || '').trim(),
      mobileCountry: mobileCountry || 'IN',
      otp: String(otp || '').trim(),
      purpose: 'registration',
    },
  });

  const verificationToken =
    result?.verificationToken ||
    result?.mobileVerificationToken ||
    result?.guardianVerificationToken ||
    result?.token ||
    result?.data?.verificationToken ||
    result?.data?.token ||
    '';

  if (!verificationToken) {
    throw new Error('OTP verified, but verification token was missing.');
  }

  return { ...result, verificationToken };
}

export async function registerStudentAccount(formData) {
  const studentCountry = formData.mobileCountry || 'IN';
  const parentCountry = formData.guardianCountry || 'IN';
  const isSameNumber =
    studentCountry === parentCountry &&
    formData.mobileNumber.trim() === formData.guardianMobile.trim();

  if (USE_MOCK_AUTH) {
    await new Promise((r) => setTimeout(r, 450));
    const mockToken = `mock_jwt_${Date.now()}`;
    await saveAuthToken(mockToken);
    return {
      success: true,
      token: mockToken,
      accountType: isSameNumber ? 'parentOnly' : 'parentAndStudent',
      user: {
        fullName: formData.fullName.trim(),
        mobileNumber: formData.mobileNumber.trim(),
        mobileCountry: studentCountry,
        guardianMobile: formData.guardianMobile.trim(),
        guardianCountry: parentCountry,
        email: formData.email.trim(),
        accountType: isSameNumber ? 'parentOnly' : 'parentAndStudent',
      },
    };
  }

  const payload = {
    mobileNumber: formData.mobileNumber.trim(),
    mobileCountry: studentCountry,
    guardianMobile: formData.guardianMobile.trim(),
    guardianCountry: parentCountry,
    fullName: formData.fullName.trim(),
    email: formData.email.trim(),
    dob: formData.dob.trim(),
    gender: formData.gender.toLowerCase(),
    password: formData.password,
    confirmPassword: formData.confirmPassword,
    mobileVerificationToken: formData.mobileVerificationToken,
    ...(!isSameNumber && formData.guardianVerificationToken
      ? { guardianVerificationToken: formData.guardianVerificationToken }
      : {}),
  };

  const result = await apiRequest('/auth/register', {
    method: 'POST',
    body: payload,
  });

  const accessToken =
    result?.accessToken || result?.token || result?.data?.accessToken || result?.data?.token;
  const refreshToken =
    result?.refreshToken || result?.data?.refreshToken;

  if (accessToken) {
    await saveAuthTokens({ accessToken, refreshToken });
  }

  return result;
}

export async function loginStudentAccount({
  mobileNumber,
  mobileCountry = 'IN',
  password,
}) {
  if (USE_MOCK_AUTH) {
    await new Promise((r) => setTimeout(r, 400));
    const mockToken = `mock_jwt_${Date.now()}`;
    await saveAuthToken(mockToken);
    return {
      success: true,
      token: mockToken,
      user: {
        mobileNumber: mobileNumber.trim(),
        mobileCountry: mobileCountry || 'IN',
      },
    };
  }

  const result = await apiRequest('/auth/login', {
    method: 'POST',
    skipAuthRefresh: true,
    body: {
      mobileNumber: mobileNumber.trim(),
      mobileCountry: mobileCountry || 'IN',
      password,
    },
  });

  const accessToken =
    result?.accessToken || result?.token || result?.data?.accessToken || result?.data?.token;
  const refreshToken =
    result?.refreshToken || result?.data?.refreshToken;

  if (accessToken) {
    await saveAuthTokens({ accessToken, refreshToken });
  }

  return result;
}

export async function getCurrentStudentAccount() {
  if (USE_MOCK_AUTH) {
    return null;
  }

  return apiRequest('/auth/me', {
    method: 'GET',
  });
}

export async function logoutStudentAccount() {
  try {
    if (!USE_MOCK_AUTH) {
      await apiRequest('/auth/logout', {
        method: 'POST',
        skipAuthRefresh: true,
      });
    }
  } catch {
    // Always clear local tokens even if server session is already expired
  } finally {
    await removeAuthToken();
  }
}

export async function resetStudentPassword({
  mobileNumber,
  mobileCountry = 'IN',
  otp,
  newPassword,
  confirmPassword,
}) {
  if (USE_MOCK_AUTH) {
    await new Promise((r) => setTimeout(r, 400));
    return {
      success: true,
      message: 'OTP verified and new password saved.',
    };
  }

  return apiRequest('/auth/reset-password', {
    method: 'POST',
    body: {
      mobileNumber: String(mobileNumber || '').trim(),
      mobileCountry: mobileCountry || 'IN',
      otp: String(otp || '').trim(),
      newPassword,
      confirmPassword,
    },
  });
}