import * as Application from 'expo-application';

/**
 * Returns the current app version.
 * @param withPrefix If true, formats with a 'v' prefix (e.g., 'v1.0.0').
 */
export const getAppVersion = (withPrefix: boolean = true): string => {
  const version = Application.nativeApplicationVersion || '1.0.0';
  return withPrefix ? `v${version}` : version;
};

export const getBuildVersion = (): string => {
  const build = Application.nativeBuildVersion || '1';
  return build;
};