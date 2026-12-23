import React, { useEffect } from 'react';
import { View } from 'react-native';
import { Stack, useRouter, useSegments, ErrorBoundaryProps } from 'expo-router';
import { AppProvider } from '@/core/providers/AppProvider';
import { NotificationProvider } from '@/core/providers/NotificationProvider';
import { GlobalErrorScreen } from '@/features/error/screens/GlobalErrorScreen';
import { initSentry, Sentry } from '@/core/sentry/sentry';
import { useNotificationListener } from '@/features/notifications/hooks/useNotificationListener';
import { useErrorStore } from '@/core/store/error.store';
import { useAuthStore } from '@/core/store/auth.store';
import { ShareIntentProvider } from 'expo-share-intent';
import { useGlobalShareIntent } from '@/features/ocr/hooks/useShareIntent';
import { STACK_SCREEN_OPTIONS } from '@/core/navigation/stackOptions';
import '../global.css';

// Initialize Sentry immediately at application startup
initSentry();

function RootLayoutNav() {
  useNotificationListener();
  useGlobalShareIntent();
  const segments = useSegments() as string[];
  const router = useRouter();
  const { hasError } = useErrorStore();
  const userToken = useAuthStore((s) => s.userToken);

  // Global Error Listener (for API / Network Errors)
  useEffect(() => {
    if (hasError && userToken && !segments.includes('error')) {
      // Instead of modal, push to the inline error tab screen
      router.push('/(protected)/(tabs)/error');
    }
  }, [hasError, userToken, segments, router]);

  return (
    <NotificationProvider>
      <View style={{ flex: 1 }}>
        <Stack screenOptions={STACK_SCREEN_OPTIONS} />
      </View>
    </NotificationProvider>
  );
}

function RootLayout() {
  return (
    <ShareIntentProvider>
      <AppProvider>
        <RootLayoutNav />
      </AppProvider>
    </ShareIntentProvider>
  );
}

export default Sentry.wrap(RootLayout);

export function ErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  // We use GlobalErrorView for the root boundary to keep the premium aesthetic
  // Note: Since this is the root layout error boundary, it might not have AppProvider context.
  // GlobalErrorView is designed to be safe without context hooks (e.g. useTheme).

  // In development, we can still print the error to console
  if (__DEV__) {
    console.error("ErrorBoundary caught:", error);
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
