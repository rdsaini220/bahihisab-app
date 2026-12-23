import * as Application from 'expo-application';
import {
  AppPlatform,
  AppVersionInfo,
  PlatformVersionConfig,
  VersionCheckConfig,
  VersionCheckResponse,
} from '../types';

export function parseBuildNumber(value?: string | null): number {
  const parsed = Number.parseInt(value ?? '', 10);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function compareSemver(current: string, minimum: string): number {
  const currentParts = current.split('.').map((part) => Number.parseInt(part, 10) || 0);
  const minimumParts = minimum.split('.').map((part) => Number.parseInt(part, 10) || 0);
  const length = Math.max(currentParts.length, minimumParts.length);

  for (let index = 0; index < length; index += 1) {
    const currentValue = currentParts[index] ?? 0;
    const minimumValue = minimumParts[index] ?? 0;

    if (currentValue > minimumValue) return 1;
    if (currentValue < minimumValue) return -1;
  }

  return 0;
}

function isPlatformConfig(value: unknown): value is PlatformVersionConfig {
  return (
    typeof value === 'object' &&
    value !== null &&
    'force_update' in value &&
    typeof (value as PlatformVersionConfig).force_update === 'boolean'
  );
}

/** Pick android/ios block from unified response, or use flat legacy response */
export function resolvePlatformVersionConfig(
  payload: VersionCheckConfig | VersionCheckResponse | null | undefined,
  platform: AppPlatform
): PlatformVersionConfig | null {
  if (!payload) return null;

  const unified = payload as VersionCheckResponse;
  if (unified.android !== undefined || unified.ios !== undefined) {
    const platformConfig = unified[platform];
    if (isPlatformConfig(platformConfig)) {
      return platformConfig;
    }
  }

  if (isPlatformConfig(payload)) {
    return payload;
  }

  return null;
}

export function isForceUpdateRequired(
  current: AppVersionInfo,
  config?: PlatformVersionConfig | null
): boolean {
  if (!config) return false;
  if (config.force_update) return true;

  if (
    typeof config.min_build_number === 'number' &&
    current.buildNumber < config.min_build_number
  ) {
    return true;
  }

  if (config.min_version && compareSemver(current.version, config.min_version) < 0) {
    return true;
  }

  return false;
}

export function isSoftUpdateAvailable(
  current: AppVersionInfo,
  config?: PlatformVersionConfig | null
): boolean {
  if (!config?.soft_update || isForceUpdateRequired(current, config)) {
    return false;
  }

  if (
    typeof config.latest_build_number === 'number' &&
    current.buildNumber < config.latest_build_number
  ) {
    return true;
  }

  if (config.latest_version && compareSemver(current.version, config.latest_version) < 0) {
    return true;
  }

  return false;
}

export function resolveStoreUrl(
  config: PlatformVersionConfig,
  platform: AppPlatform
): string | null {
  if (config.store_url) {
    return config.store_url;
  }

  if (platform === 'android') {
    return `https://play.google.com/store/apps/details?id=${Application.applicationId || 'com.bahihisab.app'}`;
  }

  return null;
}
