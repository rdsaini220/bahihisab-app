import { Platform } from 'react-native';
import * as Application from 'expo-application';
import { ENV } from '@/core/config/env';
import { AppVersionInfo } from '../types';
import { parseBuildNumber } from './version';

export function getCurrentAppVersionInfo(): AppVersionInfo {
  const platform = Platform.OS === 'ios' ? 'ios' : 'android';

  return {
    platform,
    environment: ENV.ENVIRONMENT,
    version: Application.nativeApplicationVersion ?? '1.0.0',
    buildNumber: parseBuildNumber(Application.nativeBuildVersion),
  };
}
