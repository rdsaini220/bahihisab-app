import React, { useEffect } from 'react';
import { View } from 'react-native';
import { Stack, useRouter, useSegments, ErrorBoundaryProps } from 'expo-router';
import { AppProvider } from '@/core/providers/AppProvider';
import { NotificationProvider } from '@/core/providers/NotificationProvider';
import { GlobalErrorScreen } from '@/features/error/screens/GlobalErrorScreen';
import { UpgradePlanModal } from '@/components/feedback/UpgradePlanModal';
import { initSentry, Sentry } from '@/core/sentry/sentry';
import { useNotificationListener } from '@/features/notifications/hooks/useNotificationListener';
import { useErrorStore } from '@/core/store/error.store';
import { useAuthStore } from '@/core/store/auth.store';
import { STACK_SCREEN_OPTIONS } from '@/core/navigation/stackOptions';
import '@/core/i18n';
import '../global.css';

initSentry();

function RootLayoutNav() {
  useNotificationListener();
  const segments = useSegments() as string[];
  const router = useRouter();
  const { hasError } = useErrorStore();
  const userToken = useAuthStore((s) => s.userToken);

  useEffect(() => {
    if (hasError && userToken && !segments.includes('error')) {
      router.push('/(protected)/(tabs)/error');
    }
  }, [hasError, userToken, segments, router]);

  return (
    <NotificationProvider>
      <View style={{ flex: 1 }}>
        <Stack screenOptions={STACK_SCREEN_OPTIONS} />
        <UpgradePlanModal />
      </View>
    </NotificationProvider>
  );
}

function RootLayout() {
  return (
    <AppProvider>
      <RootLayoutNav />
    </AppProvider>
  );
}

export default Sentry.wrap(RootLayout);

export function ErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  if (__DEV__) {
    console.error('ErrorBoundary caught:', error);
  }

  return (
    <GlobalErrorScreen
      title="Well, this is embarrassing."
      message="The app encountered an unexpected issue and had to stop. We've been notified."
      buttonLabel="Try Again"
      onRetry={retry}
    />
  );
}
