import { Platform } from 'react-native';
import { isRunningInExpoGo } from 'expo';
import {
  getCrashlytics,
  setUserId,
  setAttribute,
  log,
  recordError,
} from '@react-native-firebase/crashlytics';
import { logger } from '@/core/lib/logger';

function getCrashlyticsInstance() {
  if (isRunningInExpoGo() || Platform.OS === 'web') {
    return null;
  }

  try {
    return getCrashlytics();
  } catch {
    return null;
  }
}

export const crashlyticsService = {
  setUserId: async (userId: string) => {
    try {
      const crashlytics = getCrashlyticsInstance();
      if (!crashlytics) return;
      await setUserId(crashlytics, userId);
    } catch (error) {
      logger.warn('[Crashlytics] Failed to set user id', error);
    }
  },

  setAttribute: async (key: string, value: string) => {
    try {
      const crashlytics = getCrashlyticsInstance();
      if (!crashlytics) return;
      await setAttribute(crashlytics, key, value);
    } catch (error) {
      logger.warn('[Crashlytics] Failed to set attribute', error);
    }
  },

  log: async (message: string) => {
    try {
      const crashlytics = getCrashlyticsInstance();
      if (!crashlytics) return;
      log(crashlytics, message);
    } catch (error) {
      logger.warn('[Crashlytics] Failed to log message', error);
    }
  },

  recordError: async (error: unknown, jsErrorName = 'HandledError') => {
    try {
      const crashlytics = getCrashlyticsInstance();
      if (!crashlytics) return;

      const err =
        error instanceof Error
          ? error
          : new Error(typeof error === 'string' ? error : JSON.stringify(error));

      await recordError(crashlytics, err, jsErrorName);
    } catch (err) {
      logger.warn('[Crashlytics] Failed to record error', err);
    }
  },
};
