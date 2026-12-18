import { Platform } from 'react-native';
import {
  getTokens,
  saveTokens,
  clearTokens,
} from './mobileTokenStorage';

function getDefaultApiBaseUrl() {
  if (!__DEV__) {
    return 'https://api.yourdomain.com';
  }
  if (Platform.OS === 'android') {
    return 'http://10.0.2.2:3000';
  }
  return 'http://localhost:3000';
}

export const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_URL ?? getDefaultApiBaseUrl();

let refreshPromise = null;

async function refreshMobileTokens() {
  if (refreshPromise) {
    return refreshPromise;
  }

  refreshPromise = (async () => {
    const { refreshToken } = await getTokens();
    if (!refreshToken) {
      await clearTokens();
      return null;
    }

    const res = await fetch(`${API_BASE_URL}/api/auth/refresh`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Client-Platform': 'mobile',
      },
      body: JSON.stringify({ refreshToken }),
    });

    const data = await res.json().catch(() => ({}));

    if (!res.ok || !data.accessToken) {
      await clearTokens();
      return null;
    }

    await saveTokens({
      accessToken: data.accessToken,
      refreshToken: data.refreshToken ?? refreshToken,
    });

    return data.accessToken;
  })().finally(() => {
    refreshPromise = null;
  });

  return refreshPromise;
}

export async function mobileApiRequest(
  path,
  options = {},
  { retryOn401 = true, onSessionExpired = null } = {}
) {
  const { accessToken } = await getTokens();

  const makeCall = async (bearerToken) => {
    const url = `${API_BASE_URL.replace(/\/$/, '')}/${path.replace(/^\//, '')}`;
    return fetch(url, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        'X-Client-Platform': 'mobile',
        ...(bearerToken ? { Authorization: `Bearer ${bearerToken}` } : {}),
        ...options.headers,
      },
    });
  };

  let response = await makeCall(accessToken);

  if (response.status === 401 && retryOn401) {
    const newAccessToken = await refreshMobileTokens();
    if (newAccessToken) {
      response = await makeCall(newAccessToken);
    } else {
      onSessionExpired?.();
    }
  }

  const data = await response.json().catch(() => ({}));

  if (!response.ok || data.success === false) {
    const error = new Error(data.message || `Request failed (${response.status})`);
    error.status = response.status;
    error.data = data;
    throw error;
  }

  return data;
}