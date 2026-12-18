import * as SecureStore from 'expo-secure-store';

const ACCESS_TOKEN_KEY = 'admizan_access_token';
const REFRESH_TOKEN_KEY = 'admizan_refresh_token';

export async function getTokens() {
  const [accessToken, refreshToken] = await Promise.all([
    SecureStore.getItemAsync(ACCESS_TOKEN_KEY),
    SecureStore.getItemAsync(REFRESH_TOKEN_KEY),
  ]);
  return { accessToken, refreshToken };
}

export async function saveTokens({ accessToken, refreshToken }) {
  const ops = [];
  if (typeof accessToken === 'string') {
    ops.push(SecureStore.setItemAsync(ACCESS_TOKEN_KEY, accessToken));
  }
  if (typeof refreshToken === 'string') {
    ops.push(SecureStore.setItemAsync(REFRESH_TOKEN_KEY, refreshToken));
  }
  await Promise.all(ops);
}

export async function clearTokens() {
  await Promise.all([
    SecureStore.deleteItemAsync(ACCESS_TOKEN_KEY),
    SecureStore.deleteItemAsync(REFRESH_TOKEN_KEY),
  ]);
}