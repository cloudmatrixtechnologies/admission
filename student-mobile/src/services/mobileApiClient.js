import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

function getDefaultApiBaseUrl() {
  if (!__DEV__) {
    return 'https://YOUR_LIVE_BACKEND_DOMAIN/api';
  }
  if (Platform.OS === 'android') {
    return 'http://10.0.2.2:8000/api';
  }
  return 'http://localhost:8000/api';
}

export const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_URL || getDefaultApiBaseUrl();

export const USE_MOCK_AUTH =
  process.env.EXPO_PUBLIC_MOCK_AUTH === 'true';

const ACCESS_TOKEN_KEY = 'admizan_auth_token';
const REFRESH_TOKEN_KEY = 'admizan_refresh_token';

async function setStorageItem(key, value) {
  if (!value) return;
  if (Platform.OS === 'web') {
    localStorage.setItem(key, String(value));
    return;
  }
  await SecureStore.setItemAsync(key, String(value));
}

async function getStorageItem(key) {
  try {
    if (Platform.OS === 'web') {
      return localStorage.getItem(key);
    }
    return await SecureStore.getItemAsync(key);
  } catch {
    return null;
  }
}

async function removeStorageItem(key) {
  try {
    if (Platform.OS === 'web') {
      localStorage.removeItem(key);
      return;
    }
    await SecureStore.deleteItemAsync(key);
  } catch {
    // Ignore storage cleanup errors
  }
}

export async function saveAuthToken(token) {
  await setStorageItem(ACCESS_TOKEN_KEY, token);
}

export async function saveAuthTokens({ accessToken, refreshToken }) {
  await Promise.all([
    accessToken ? setStorageItem(ACCESS_TOKEN_KEY, accessToken) : Promise.resolve(),
    refreshToken ? setStorageItem(REFRESH_TOKEN_KEY, refreshToken) : Promise.resolve(),
  ]);
}

export const setAuthTokens = saveAuthTokens;

export async function getAuthToken() {
  return getStorageItem(ACCESS_TOKEN_KEY);
}

export async function getRefreshToken() {
  return getStorageItem(REFRESH_TOKEN_KEY);
}

export async function removeAuthToken() {
  await Promise.all([
    removeStorageItem(ACCESS_TOKEN_KEY),
    removeStorageItem(REFRESH_TOKEN_KEY),
  ]);
}

let refreshInFlight = null;

async function refreshSessionTokens() {
  if (refreshInFlight) {
    return refreshInFlight;
  }

  refreshInFlight = (async () => {
    const refreshToken = await getRefreshToken();
    if (!refreshToken) {
      await removeAuthToken();
      return null;
    }

    const res = await fetch(`${API_BASE_URL}/auth/refresh`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Client-Platform': 'mobile',
      },
      body: JSON.stringify({ refreshToken }),
    });

    const data = await res.json().catch(() => ({}));

    if (!res.ok || !data?.accessToken) {
      // Do not wipe tokens on 429 (REFRESH_TOO_EARLY)
      if (res.status !== 429) {
        await removeAuthToken();
      }
      return null;
    }

    await saveAuthTokens({
      accessToken: data.accessToken,
      refreshToken: data.refreshToken || refreshToken,
    });

    return data.accessToken;
  })().finally(() => {
    refreshInFlight = null;
  });

  return refreshInFlight;
}

export async function apiRequest(endpoint, options = {}, _retried = false) {
  const token = await getAuthToken();
  const isFormData = options.body instanceof FormData;
  const { skipAuthRefresh = false, headers: customHeaders, ...fetchOptions } = options;

  const requestHeaders = {
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(!isFormData ? { 'Content-Type': 'application/json' } : {}),
    ...(customHeaders || {}),
  };

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...fetchOptions,
    headers: requestHeaders,
    body:
      fetchOptions.body && !isFormData && typeof fetchOptions.body !== 'string'
        ? JSON.stringify(fetchOptions.body)
        : fetchOptions.body,
  });

  if (response.status === 401 && !skipAuthRefresh && !_retried) {
    const newAccessToken = await refreshSessionTokens();
    if (newAccessToken) {
      return apiRequest(endpoint, options, true);
    }
  }

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const error = new Error(
      data?.message ||
        (response.status === 429
          ? 'Too many requests. Please wait before trying again.'
          : 'Request failed. Please check your details and try again.')
    );
    error.status = response.status;
    error.errors = data?.errors || null;
    throw error;
  }

  return data;
}