export type AppPlatform = 'android' | 'ios';

export interface AppVersionInfo {
  version: string;
  buildNumber: number;
  platform: AppPlatform;
  environment: string;
}

export interface PlatformVersionConfig {
  force_update: boolean;
  soft_update?: boolean;
  min_version?: string;
  min_build_number?: number;
  latest_version?: string;
  latest_build_number?: number;
  title?: string;
  message?: string;
  store_url?: string;
}

/** Flat config (legacy / platform-filtered API response) */
export interface VersionCheckConfig extends PlatformVersionConfig {
  store_url_android?: string;
  store_url_ios?: string;
}

/** Unified API response with per-platform rules */
export interface VersionCheckResponse {
  android?: PlatformVersionConfig;
  ios?: PlatformVersionConfig;
}

export interface VersionCheckParams {
  platform: AppPlatform;
  version: string;
  build_number: number;
  environment: string;
}
