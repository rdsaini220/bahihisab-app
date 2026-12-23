import { Platform } from 'react-native';
import { isRunningInExpoGo } from 'expo';
import { getAnalytics, setAnalyticsCollectionEnabled } from '@react-native-firebase/analytics';
import { getCrashlytics, setCrashlyticsCollectionEnabled } from '@react-native-firebase/crashlytics';
import Constants from 'expo-constants';
import { logger } from '@/core/lib/logger';

let initialized = false;

/**
 * Firebase native modules require a custom/dev client build.
 * Safe no-op in Expo Go or when native modules are unavailable.
 */
export async function initFirebase(): Promise<void> {
  if (initialized || isRunningInExpoGo() || Platform.OS === 'web') {
    return;
  }

  try {
    const analytics = getAnalytics();
    const crashlytics = getCrashlytics();

    const enableAnalytics = Constants.expoConfig?.extra?.enableAnalytics ?? !__DEV__;
    const enableCrashlytics = Constants.expoConfig?.extra?.enableCrashlytics ?? !__DEV__;

    await setAnalyticsCollectionEnabled(analytics, enableAnalytics);
    await setCrashlyticsCollectionEnabled(crashlytics, enableCrashlytics);

    initialized = true;
    logger.info('[Firebase] Analytics + Crashlytics ready');
  } catch (error) {
    logger.warn('[Firebase] Init skipped (native module missing or misconfigured)', error);
  }
}

export function isFirebaseReady(): boolean {
  return initialized;
}
