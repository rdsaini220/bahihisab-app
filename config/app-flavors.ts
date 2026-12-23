export type AppVariant = 'development' | 'staging' | 'production';

export const APP_VARIANTS: AppVariant[] = ['development', 'staging', 'production'];

export interface AppFlavorConfig {
  name: string;
  bundleIdentifier: string;
  defaultApiUrl: string;
  channel: string;
  sentryEnv: string;
  appIcon: string;
  adaptiveIconForeground: string;
  scheme: string;
  enableAnalytics: boolean;
  enableCrashlytics: boolean;
}

const BASE_BUNDLE_ID = 'com.bahihisab.app';
const SCHEME_NAME = 'bahihisab';

export const APP_FLAVORS: Record<AppVariant, AppFlavorConfig> = {
  development: {
    name: 'BahiHisab Dev',
    bundleIdentifier: `${BASE_BUNDLE_ID}.dev`, // com.bahihisab.app.dev
    defaultApiUrl: 'http://localhost:8000/api/v1',
    channel: 'development',
    sentryEnv: 'development',
    appIcon: './src/assets/app-icons/dev/icon.png',
    adaptiveIconForeground: './src/assets/app-icons/dev/android-icon-foreground.png',
    scheme: `${SCHEME_NAME}-dev`,
    enableAnalytics: false,
    enableCrashlytics: false,
  },
  staging: {
    name: 'BahiHisab Stg',
    bundleIdentifier: `${BASE_BUNDLE_ID}.staging`, // com.bahihisab.app.staging
    defaultApiUrl: 'https://api-staging.bahihisab.com/api/v1',
    channel: 'staging',
    sentryEnv: 'staging',
    appIcon: './src/assets/app-icons/staging/icon.png',
    adaptiveIconForeground: './src/assets/app-icons/staging/android-icon-foreground.png',
    scheme: `${SCHEME_NAME}-staging`,
    enableAnalytics: true,
    enableCrashlytics: true,
  },
  production: {
    name: 'BahiHisab',
    bundleIdentifier: BASE_BUNDLE_ID, // com.bahihisab.app
    defaultApiUrl: 'https://api.bahihisab.com/api/v1',
    channel: 'production',
    sentryEnv: 'production',
    appIcon: './src/assets/app-icons/base/icon.png',
    adaptiveIconForeground: './src/assets/app-icons/base/android-icon-foreground.png',
    scheme: SCHEME_NAME,
    enableAnalytics: true,
    enableCrashlytics: true,
  },
};

export function resolveAppVariant(value?: string): AppVariant {
  if (value === 'staging' || value === 'production' || value === 'development') {
    return value;
  }
  return 'development';
}

export function getAppFlavor(variant?: string): AppFlavorConfig {
  return APP_FLAVORS[resolveAppVariant(variant)];
}