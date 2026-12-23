import React, { useEffect } from 'react';
import { useNavigationContainerRef } from 'expo-router';
import { navigationIntegration } from './sentry';
import { logger } from '@/core/lib/logger';

interface SentryProviderProps {
  children: React.ReactNode;
}

/**
 * 🛡️ Sentry Provider Component
 * Automatically hooks into Expo Router's navigation ref to log transitions and render timings.
 */
export const SentryProvider: React.FC<SentryProviderProps> = ({ children }) => {
  const navigationRef = useNavigationContainerRef();

  useEffect(() => {
    if (navigationRef) {
      navigationIntegration.registerNavigationContainer(navigationRef);
      logger.info('[Sentry] Registered navigation container integration');
    }
  }, [navigationRef]);

  return <>{children}</>;
};
