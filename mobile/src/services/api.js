import axios from 'axios';
import { Platform } from 'react-native';

import { clearStoredToken, getStoredToken } from '@/services/tokenStorage';

const PLACEHOLDER_HOST = 'REPLACE_WITH_YOUR_DEPLOYED_BACKEND_URL';

function resolveBaseUrl() {
  const envUrl = process.env.EXPO_PUBLIC_API_URL;
  const trimmed =
    envUrl && typeof envUrl === 'string' ? envUrl.trim().replace(/\/+$/, '') : '';

  if (trimmed && !trimmed.includes(PLACEHOLDER_HOST)) {
    // Reject insecure HTTP endpoints in production release builds
    if (!__DEV__ && trimmed.startsWith('http://')) {
      return '';
    }
    return trimmed;
  }

  // Strictly refuse localhost / emulator fallback in production release builds
  if (!__DEV__) {
    return '';
  }

  // Development-only defaults (override via mobile/.env for physical Android devices)
  if (Platform.OS === 'android') {
    return 'http://10.0.2.2:5000/api';
  }
  return 'http://localhost:5000/api';
}

export const API_BASE_URL = resolveBaseUrl();
export const IS_API_CONFIGURED = Boolean(API_BASE_URL);

let unauthorizedHandler = null;
let cachedToken = null;

export function setAuthTokenCache(token) {
  cachedToken = token || null;
}

export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = typeof handler === 'function' ? handler : null;
}

const api = axios.create({
  baseURL: API_BASE_URL || undefined,
  timeout: 12000,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

// Block requests cleanly if a production build is missing a valid HTTPS backend URL
api.interceptors.request.use(
  async (config) => {
    if (!API_BASE_URL) {
      const err = new Error(
        'Production backend URL is not configured. Set EXPO_PUBLIC_API_URL to your deployed HTTPS API before releasing.'
      );
      err.status = 0;
      err.code = 'API_NOT_CONFIGURED';
      err.isNormalized = true;
      return Promise.reject(err);
    }

    const token = cachedToken || (await getStoredToken());
    if (token) {
      config.headers = config.headers || {};
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Handle HTTP & expired-token errors consistently
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const status = error?.response?.status;
    const requestUrl = String(error?.config?.url || '');
    const isAuthAttempt =
      requestUrl.includes('/auth/login') || requestUrl.includes('/auth/register');

    if (status === 401 && !isAuthAttempt) {
      cachedToken = null;
      await clearStoredToken();
      if (unauthorizedHandler) {
        unauthorizedHandler(
          error?.response?.data?.message || 'Your session has expired. Please log in again.'
        );
      }
    }

    return Promise.reject(normalizeApiError(error));
  }
);

export function normalizeApiError(error) {
  if (error?.isNormalized) {
    return error;
  }

  if (error?.response) {
    const status = error.response.status;
    const serverMessage = error.response.data?.message;
    const code = error.response.data?.code || null;
    const err = new Error(serverMessage || `Request failed (${status}).`);
    err.status = status;
    err.code = code;
    err.isNormalized = true;
    return err;
  }

  if (error?.code === 'ECONNABORTED') {
    const err = new Error('Request timed out. Please check your connection and try again.');
    err.status = 0;
    err.code = 'TIMEOUT';
    err.isNormalized = true;
    return err;
  }

  const err = new Error(
    __DEV__
      ? `Cannot reach the MindTrack AI server at ${API_BASE_URL || '(unconfigured)'}. Ensure the backend is running.`
      : 'Unable to connect to MindTrack AI right now. Please check your internet connection and try again.'
  );
  err.status = 0;
  err.code = 'NETWORK_ERROR';
  err.isNormalized = true;
  return err;
}

export default api;
