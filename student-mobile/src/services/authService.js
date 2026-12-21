import {
  apiRequest,
  USE_MOCK_AUTH,
  saveAuthToken,
  saveAuthTokens,
  removeAuthToken,
} from './mobileApiClient';

export async function requestOtpCode(
  mobileNumber,
  mobileCountry = 'IN',
  purpose = 'registration'
) {
  if (USE_MOCK_AUTH) {
    await new Promise((r) => setTimeout(r, 350));
    return {
      success: true,
      message: 'Dev OTP sent (enter any 6 digits, e.g. 123456).',
    };
  }

  return apiRequest('/auth/otp/request', {
    method: 'POST',
    skipAuthRefresh: true,
    body: {
      mobileNumber: String(mobileNumber || '').trim(),
      mobileCountry: (mobileCountry || 'IN').toUpperCase(),
      purpose,
    },
  });
}

export async function verifyOtpCode(
  mobileNumber,
  otp,
  mobileCountry = 'IN',
  purpose = 'registration'
) {
  if (USE_MOCK_AUTH) {
    await new Promise((r) => setTimeout(r, 350));
    return {
      success: true,
      verificationToken: `dev_verify_${mobileNumber}_${Date.now()}`,
    };
  }

  const result = await apiRequest('/auth/otp/verify', {
    method: 'POST',
    skipAuthRefresh: true,
    body: {
      mobileNumber: String(mobileNumber || '').trim(),
      mobileCountry: (mobileCountry || 'IN').toUpperCase(),
      otp: String(otp || '').trim(),
      purpose,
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

  if (purpose !== 'login' && !verificationToken) {
    throw new Error('OTP verified, but verification token was missing.');
  }

  return { ...result, verificationToken };
}

export async function requestRegistrationOtp(mobileNumber, mobileCountry = 'IN') {
  return requestOtpCode(mobileNumber, mobileCountry, 'registration');
}

export async function verifyRegistrationOtp(
  mobileNumber,
  otp,
  mobileCountry = 'IN'
) {
  return verifyOtpCode(mobileNumber, otp, mobileCountry, 'registration');
}

export async function registerStudentAccount(formData) {
  const studentCountry = (formData.mobileCountry || 'IN').toUpperCase();
  const parentCountry = (formData.guardianCountry || 'IN').toUpperCase();
  const isSameNumber =
    studentCountry === parentCountry &&
    String(formData.mobileNumber || '').trim() ===
      String(formData.guardianMobile || '').trim();

  if (USE_MOCK_AUTH) {
    await new Promise((r) => setTimeout(r, 450));
    const mockToken = `mock_jwt_${Date.now()}`;
    await saveAuthToken(mockToken);
    return {
      success: true,
      token: mockToken,
      accountType: isSameNumber ? 'parentOnly' : 'parentAndStudent',
      user: {
        fullName: String(formData.fullName || '').trim(),
        mobileNumber: String(formData.mobileNumber || '').trim(),
        mobileCountry: studentCountry,
        guardianMobile: String(formData.guardianMobile || '').trim(),
        guardianCountry: parentCountry,
        email: String(formData.email || '').trim(),
        accountType: isSameNumber ? 'parentOnly' : 'parentAndStudent',
      },
    };
  }

  const dobValue = String(formData.dateOfBirth || formData.dob || '').trim();

  const payload = {
    mobileNumber: String(formData.mobileNumber || '').trim(),
    mobileCountry: studentCountry,
    guardianMobile: String(formData.guardianMobile || '').trim(),
    guardianCountry: parentCountry,
    parentRelationship: formData.parentRelationship || 'father',
    fullName: String(formData.fullName || '').trim(),
    email: String(formData.email || '').trim(),
    dateOfBirth: dobValue,
    ...(formData.gender ? { gender: String(formData.gender).toLowerCase() } : {}),
    password: formData.password,
    confirmPassword: formData.confirmPassword,
    mobileVerificationToken: formData.mobileVerificationToken,
    ...(!isSameNumber && formData.guardianVerificationToken
      ? { guardianVerificationToken: formData.guardianVerificationToken }
      : {}),
    ...(formData.religion?.trim() ? { religion: formData.religion.trim() } : {}),
    ...(formData.caste?.trim() ? { caste: formData.caste.trim() } : {}),
    ...(formData.community ? { community: formData.community } : {}),
    ...(formData.motherTongue?.trim()
      ? { motherTongue: formData.motherTongue.trim() }
      : {}),
    ...(formData.bloodGroup ? { bloodGroup: formData.bloodGroup } : {}),
  };

  const result = await apiRequest('/auth/register', {
    method: 'POST',
    skipAuthRefresh: true,
    body: payload,
  });

  const accessToken =
    result?.accessToken ||
    result?.token ||
    result?.data?.accessToken ||
    result?.data?.token;
  const refreshToken = result?.refreshToken || result?.data?.refreshToken;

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
        mobileNumber: String(mobileNumber || '').trim(),
        mobileCountry: (mobileCountry || 'IN').toUpperCase(),
      },
    };
  }

  const result = await apiRequest('/auth/login', {
    method: 'POST',
    skipAuthRefresh: true,
    body: {
      mobileNumber: String(mobileNumber || '').trim(),
      mobileCountry: (mobileCountry || 'IN').toUpperCase(),
      password,
    },
  });

  const accessToken =
    result?.accessToken ||
    result?.token ||
    result?.data?.accessToken ||
    result?.data?.token;
  const refreshToken = result?.refreshToken || result?.data?.refreshToken;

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
  verificationToken,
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
    skipAuthRefresh: true,
    body: {
      mobileNumber: String(mobileNumber || '').trim(),
      mobileCountry: (mobileCountry || 'IN').toUpperCase(),
      verificationToken: String(verificationToken || '').trim(),
      newPassword,
      confirmPassword,
    },
  });
}