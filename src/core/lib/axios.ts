import axios, { AxiosError } from 'axios';
import {
  advanceSessionGeneration,
  assertCurrentSession,
  getSessionGeneration,
  isCurrentSession,
} from '@/core/session/sessionGeneration';

import { ENV } from '../config/env';
import { logger } from '@/core/lib/logger';
import { useAuthStore } from '../store/auth.store';
import { useErrorStore } from '../store/error.store';
import { useShopStore } from '../store/shop.store';
import { getDeviceInfo } from '@/features/auth/utils/getDeviceInfo';

declare module 'axios' {
  interface AxiosRequestConfig {
    _sessionGeneration?: number;
    _retry?: boolean;
  }
}
const BASE_URL = ENV.API_URL || 'https://api.bahihisab.com/api/v1';

export const httpClient = axios.create({
  baseURL: BASE_URL,
  timeout: 30000, // Large Scale apps often need 30s for slow mobile networks
  headers: {
    'Content-Type': 'application/json',
  },
});

// --- 🛡️ Request Interceptor ---
httpClient.interceptors.request.use(
  (config) => {
    config._sessionGeneration ??= getSessionGeneration();
    assertCurrentSession(config._sessionGeneration);
    const isAuthRoute = config.url?.includes('/auth/');
    if (refreshPromise && !isAuthRoute && !config._retry) {
      return refreshPromise.then((token) => {
        assertCurrentSession(config._sessionGeneration!);
        if (!token) throw new Error('Token refresh unavailable');
        config.headers.Authorization = `Bearer ${token}`;
        return config;
      });
    }

    const token = useAuthStore.getState().userToken;
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    } else {
      delete config.headers.Authorization;
    }
    const activeShopId = useShopStore.getState().activeShop?.id;
    if (activeShopId) {
      config.headers['X-Shop-Id'] = activeShopId;
    } else {
      delete config.headers['X-Shop-Id'];
    }
    const appLang = useShopStore.getState().locale || 'hi-Latn';
    config.headers['X-App-Lang'] = appLang;
    config.headers['Accept-Language'] = appLang;
    return config;
  },
  (error) => Promise.reject(error)
);

let refreshPromise: Promise<string | null> | null = null;
let refreshController: AbortController | null = null;

export const resetAxiosAuth = () => {
  advanceSessionGeneration();
  refreshController?.abort();
  refreshController = null;
  refreshPromise = null;
  delete httpClient.defaults.headers.common['Authorization'];
};

/**
 * Robust Refresh Token Function with Single Flight and Session Generation Protection
 */
export const refreshAuthToken = async (): Promise<string | null> => {
  if (refreshPromise) {
    return refreshPromise;
  }

  const capturedSession = getSessionGeneration();
  const controller = new AbortController();
  refreshController = controller;

  const pending = (async () => {
    try {
      const state = useAuthStore.getState();
      const refreshToken = state.refreshToken;

      if (!refreshToken) {
        state.logout();
        return null;
      }

      let deviceInfo;
      try {
        deviceInfo = await getDeviceInfo();
      } catch (e) {
        logger.info('Could not fetch device info for refresh token', e);
      }

      assertCurrentSession(capturedSession);
      const activeShopId = useShopStore.getState().activeShop?.id;
      const response = await axios.post(
        `${BASE_URL}/auth/refresh`,
        {
          refreshToken: refreshToken,
          ...(deviceInfo ? { device_info: deviceInfo } : {}),
        },
        {
          timeout: 30000,
          signal: controller.signal,
          headers: activeShopId ? { 'X-Shop-Id': activeShopId } : undefined,
        }
      );

      // Discard response if logout or new login occurred during network call
      if (!isCurrentSession(capturedSession)) {
        logger.info('Discarding stale token refresh response due to session change.');
        return null;
      }

      const resData = response.data;
      const accessToken = resData.data?.accessToken || resData.accessToken;
      const newRefreshToken = resData.data?.refreshToken || resData.refreshToken;

      if (__DEV__) {
        logger.info(`✅ [API Refresh Token SUCCESS]: ${response.config.url}`);
      }
      if (!accessToken) throw new Error('Invalid refresh response');

      if (useAuthStore.getState().refreshToken) {
        state.setTokens(accessToken, newRefreshToken || refreshToken);
      }
      return accessToken;
    } catch (refreshError: unknown) {
      if (!isCurrentSession(capturedSession)) {
        return null;
      }

      if (axios.isAxiosError(refreshError) && refreshError.response) {
        const status = refreshError.response.status;
        if (status === 401 || status === 403) {
          logger.info(
            `❌ Token Expired/Revoked (${status}). Logging out.`,
            refreshError.response.data
          );
          useAuthStore.getState().logout();
        } else {
          logger.info(
            `🌐 Server/Transient error (${status}) during refresh, keeping session alive.`
          );
        }
      } else {
        logger.info(
          '🌐 Refresh failed due to network/server, keeping session alive.',
          (refreshError as Error).message || refreshError
        );
      }
      return null;
    }
  })();

  refreshPromise = pending;
  void pending.finally(() => {
    if (refreshPromise === pending) {
      refreshPromise = null;
      refreshController = null;
    }
  });
  return pending;
};

// --- 🛡️ Response Interceptor ---
httpClient.interceptors.response.use(
  (response) => {
    if (response.config._sessionGeneration !== undefined) {
      assertCurrentSession(response.config._sessionGeneration);
    }
    if (__DEV__) {
      const { userToken } = useAuthStore.getState();
      logger.info(
        `✅ [API SUCCESS]: ${response.config.url}`,
        JSON.stringify(
          {
            userToken: userToken,
            url: response?.config?.url,
            response: response?.data,
          },
          null,
          2
        )
      );
    }
    return response;
  },
  async (error: AxiosError) => {
    // ✅ Ignore canceled requests (e.g., when opening image picker or unmounting components)
    if (axios.isCancel(error) || error.name === 'CanceledError' || error.message === 'canceled') {
      return Promise.reject(error);
    }

    if (error.config?._sessionGeneration !== undefined) {
      assertCurrentSession(error.config._sessionGeneration);
    }

    if (__DEV__) {
      const { userToken } = useAuthStore.getState();
      logger.info(
        '❌ [API ERROR DATA]:\n',
        JSON.stringify(
          {
            userToken: userToken,
            url: error?.config?.url,
            message: error?.message,
            response: error?.response?.data,
          },
          null,
          2
        )
      );
    }

    const originalRequest = error.config;

    if (!originalRequest) return Promise.reject(error);

    // ✅ Skip Auth Routes (Login loop protection)
    const isAuthRoute = originalRequest.url?.includes('/auth/');
    if (isAuthRoute) {
      return Promise.reject(error);
    }

    // Retry once after the shared refresh, within the originating session.
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;
      const captured = originalRequest._sessionGeneration ?? getSessionGeneration();
      const newToken = await refreshAuthToken();
      assertCurrentSession(captured);
      if (!newToken) return Promise.reject(error);
      originalRequest.headers.Authorization = `Bearer ${newToken}`;
      return httpClient(originalRequest);
    }

    // A missing response usually means a slow or temporarily unavailable connection.
    // Let React Query keep/retry the request instead of interrupting the user with a
    // global error screen. The screen is reserved for actual server failures below.
    if (!error.response) {
      logger.info('Request did not receive a response; retaining the current screen.', {
        code: error.code,
        message: error.message,
      });
      return Promise.reject(error);
    }

    // ✅ Server Errors (500)
    if (error.response.status >= 500) {
      logger.warn('Server Error Response:', error.response?.data || error);
      const isUserAuthenticated = Boolean(useAuthStore.getState().userToken);
      if (isUserAuthenticated) {
        useErrorStore
          .getState()
          .showError(
            'Server Error',
            'Our servers are currently experiencing issues. Please try again later.'
          );
      }
    }

    return Promise.reject(error);
  }
);
