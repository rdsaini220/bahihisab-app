import { useMemo } from 'react';
import { useAppQuery } from '@/core/hooks/useAppQuery';
import { queryKeys } from '@/core/constants/queryKeys';
import { getCurrentAppVersionInfo } from '../utils/device';
import {
  isForceUpdateRequired,
  isSoftUpdateAvailable,
  resolvePlatformVersionConfig,
  resolveStoreUrl,
} from '../utils/version';
import { VersionCheckConfig, VersionCheckResponse } from '../types';

type VersionCheckApiResponse = VersionCheckResponse | VersionCheckConfig;

export function useForceUpdate() {
  const currentVersion = useMemo(() => getCurrentAppVersionInfo(), []);

  const versionQuery = useAppQuery<VersionCheckApiResponse>({
    queryKey: queryKeys.appVersionCheck(currentVersion),
    endpoint: '/app-version/version-check',
    apiOptions: {
      params: {
        platform: currentVersion.platform,
        version: currentVersion.version,
        build_number: currentVersion.buildNumber,
        environment: currentVersion.environment,
      },
    },
    showErrorToast: false,
    policy: 'static',
    queryOptions: {
      enabled: !__DEV__,
      retry: 1,
    },
  });

  const platformConfig = resolvePlatformVersionConfig(
    versionQuery.data,
    currentVersion.platform
  );
  const requiresForceUpdate = isForceUpdateRequired(currentVersion, platformConfig);
  const hasSoftUpdate = isSoftUpdateAvailable(currentVersion, platformConfig);
  const storeUrl = platformConfig
    ? resolveStoreUrl(platformConfig, currentVersion.platform)
    : null;

  return {
    currentVersion,
    config: platformConfig,
    requiresForceUpdate,
    hasSoftUpdate,
    storeUrl,
    isChecking: versionQuery.isLoading,
    refetch: versionQuery.refetch,
  };
}
