import * as Sentry from '@sentry/react-native';
import { isRunningInExpoGo } from 'expo';
import { logger } from '@/core/lib/logger';
import { scrubSensitiveData } from '@/core/privacy';

// Initialize navigation integration for Expo Router performance tracking
export const navigationIntegration = Sentry.reactNavigationIntegration({
  enableTimeToInitialDisplay: !isRunningInExpoGo(),
});

/**
 * 🚀 Sentry Initialization
 * Registers Sentry for global exception logging and performance tracing.
 */
let isSentryInitialized = false;

export const initSentry = () => {
  if (isSentryInitialized) return;
  const dsn = process.env.EXPO_PUBLIC_SENTRY_DSN;

  if (!dsn) {
    logger.warn('[Sentry] No DSN provided in EXPO_PUBLIC_SENTRY_DSN. Sentry is disabled.');
    return;
  }

  Sentry.init({
    dsn,
    debug: false, // Disabled Sentry debug logs during development
    environment: __DEV__ ? 'development' : 'production',
    tracesSampleRate: __DEV__ ? 1.0 : 0.2, // 20% in production, 100% in development
    sendDefaultPii: false,
    integrations: [navigationIntegration],
    enableNativeFramesTracking: !isRunningInExpoGo(),
    beforeSend(event) {
      return scrubSensitiveData(event);
    },
    beforeBreadcrumb(breadcrumb) {
      return scrubSensitiveData(breadcrumb);
    },
  });

  isSentryInitialized = true;
  logger.info('[Sentry] Initialized successfully in', __DEV__ ? 'development' : 'production');
};

export { Sentry };
