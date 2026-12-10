import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ADMIN_APP_URL, SERVER_APP_HEADERS } from '../global/constant';
import {
  ADMIN_TOKEN_KEY,
  handleAdminUnauthorized,
  refreshAdminTokenIfNeeded,
} from './adminTokenRefresh';
import {
  decryptPayload,
  encryptPayload,
  isEncryptedEnvelope,
} from './payloadCrypto';

const api = axios.create({
  baseURL: ADMIN_APP_URL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
    ...SERVER_APP_HEADERS,
  },
});

let handling401 = false;

api.interceptors.request.use(async config => {
  config.headers = {
    ...SERVER_APP_HEADERS,
    ...(config.headers || {}),
  };

  if (!config.url?.includes('/auth/refresh-token')) {
    await refreshAdminTokenIfNeeded();
  }

  const token = await AsyncStorage.getItem(ADMIN_TOKEN_KEY);
  if (token) {
    config.headers.Authorization = token.startsWith('Bearer ')
      ? token
      : `Bearer ${token}`;
  }

  const method = String(config.method || 'get').toLowerCase();
  const isFormData =
    typeof FormData !== 'undefined' && config.data instanceof FormData;
  if (
    ['post', 'put', 'patch'].includes(method) &&
    config.data &&
    !config.skipEncryption &&
    !isFormData
  ) {
    const encrypted = encryptPayload(config.data);
    if (!isEncryptedEnvelope(encrypted)) {
      throw new Error('Payload encryption failed');
    }
    config.data = encrypted;
    config.headers['x-payload-encrypted'] = 'true';
  }
  return config;
});

api.interceptors.response.use(
  response => {
    if (isEncryptedEnvelope(response?.data)) {
      response.data = decryptPayload(
        response.data.encryptedData,
        response.data.iv,
        response.data.tag,
      );
    }
    return response;
  },
  async error => {
    if (isEncryptedEnvelope(error?.response?.data)) {
      try {
        error.response.data = decryptPayload(
          error.response.data.encryptedData,
          error.response.data.iv,
          error.response.data.tag,
        );
      } catch (_) {
        // Keep the original error when the encrypted error body is invalid.
      }
    }
    const status = error?.response?.status;
    const originalRequest = error?.config;
    const isRefreshCall = originalRequest?.url?.includes('/auth/refresh-token');

    if (status === 401 && originalRequest && !originalRequest._retry && !isRefreshCall) {
      originalRequest._retry = true;
      const result = await refreshAdminTokenIfNeeded({ force: true });
      if (result.token) {
        originalRequest.headers.Authorization = result.token.startsWith('Bearer ')
          ? result.token
          : `Bearer ${result.token}`;
        return api(originalRequest);
      }

      // Refresh failed — session is dead; sign out once.
      if (!handling401) {
        handling401 = true;
        try {
          await handleAdminUnauthorized();
        } finally {
          setTimeout(() => {
            handling401 = false;
          }, 500);
        }
      }
      return Promise.reject(error);
    }

    // Auth refresh endpoint itself rejected — clear session.
    if (status === 401 && isRefreshCall && !handling401) {
      handling401 = true;
      try {
        await handleAdminUnauthorized();
      } finally {
        setTimeout(() => {
          handling401 = false;
        }, 500);
      }
    }

    return Promise.reject(error);
  },
);

export default api;
