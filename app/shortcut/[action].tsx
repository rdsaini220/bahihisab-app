import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useLocalSearchParams, useNavigationContainerRef, useRouter } from 'expo-router';
import { EmptyState } from '@/components/feedback/EmptyState';
import { Button } from '@/components/ui/atoms/Button';
import { Spinner } from '@/components/ui/atoms/Spinner';
import { SplashScreen } from '@/components/ui/organisms/SplashScreen';
import { AppContainer } from '@/components/ui/templates/AppContainer';
import { ScreenContainer } from '@/components/ui/templates/ScreenContainer';
import {
  normalizeShortcutAction,
  resolveAppShortcutTarget,
} from '@/core/navigation/appShortcuts';
import { routes } from '@/core/navigation/routes';
import {
  safeNavigateWithRetry,
  waitUntilNavigationReady,
} from '@/core/navigation/safeNavigate';
import { useAuthStore } from '@/core/store/auth.store';
import { useShortcutStore } from '@/core/store/shortcut.store';

export default function AppShortcutBridgeScreen() {
  const router = useRouter();
  const navigationRef = useNavigationContainerRef();
  const { action } = useLocalSearchParams<{ action?: string | string[] }>();
  const { isHydrated, userToken, hasSeenOnboarding } = useAuthStore();
  const setPendingAction = useShortcutStore((s) => s.setPendingAction);
  const handledRef = useRef<string | null>(null);
  const [hasTimedOut, setHasTimedOut] = useState(false);
  const [retryCount, setRetryCount] = useState(0);

  const normalizedAction = normalizeShortcutAction(action);

  const handleRetry = useCallback(() => {
    handledRef.current = null;
    setHasTimedOut(false);
    setRetryCount((prev) => prev + 1);
  }, []);

  const handleGoHome = useCallback(() => {
    handledRef.current = null;
    setPendingAction(null);
    const fallbackTarget = !hasSeenOnboarding
      ? routes.auth.onboarding
      : !userToken
        ? routes.auth.login
        : routes.tabs.home;
    void safeNavigateWithRetry(() => router.replace(fallbackTarget), 10, 100).catch(() => {});
  }, [hasSeenOnboarding, router, setPendingAction, userToken]);

  useEffect(() => {
    if (!isHydrated) return;

    let active = true;

    const navigateToTarget = async () => {
      const checkActive = () => active;
      const isReady = await waitUntilNavigationReady(
        () => navigationRef.isReady(),
        10000,
        60,
        checkActive
      );
      if (!active) return;
      if (!isReady) {
        setHasTimedOut(true);
        return;
      }

      if (!hasSeenOnboarding) {
        if (normalizedAction) setPendingAction(normalizedAction);
        try {
          const ok = await safeNavigateWithRetry(
            () => router.replace(routes.auth.onboarding),
            20,
            100,
            checkActive
          );
          if (active && !ok) setHasTimedOut(true);
        } catch {
          if (active) setHasTimedOut(true);
        }
        return;
      }

      if (!userToken) {
        if (normalizedAction) setPendingAction(normalizedAction);
        try {
          const ok = await safeNavigateWithRetry(
            () => router.replace(routes.auth.login),
            20,
            100,
            checkActive
          );
          if (active && !ok) setHasTimedOut(true);
        } catch {
          if (active) setHasTimedOut(true);
        }
        return;
      }

      const navKey = normalizedAction || 'home';
      if (handledRef.current === navKey) return;

      const target = resolveAppShortcutTarget(normalizedAction ?? undefined);
      try {
        const ok = await safeNavigateWithRetry(() => router.replace(target), 20, 100, checkActive);
        if (!active) return;
        if (ok) {
          handledRef.current = navKey;
        } else {
          setHasTimedOut(true);
        }
      } catch {
        if (active) setHasTimedOut(true);
      }
    };

    void navigateToTarget();

    return () => {
      active = false;
    };
  }, [
    hasSeenOnboarding,
    isHydrated,
    navigationRef,
    normalizedAction,
    retryCount,
    router,
    setPendingAction,
    userToken,
  ]);

  if (!isHydrated) {
    return <SplashScreen onFinish={() => {}} />;
  }

  if (hasTimedOut) {
    return (
      <ScreenContainer includeSafeArea>
        <AppContainer className="flex-1 justify-center">
          <EmptyState
            type="error"
            icon="flash-outline"
            title="Unable to open shortcut"
            description="Navigation is taking longer than expected. Please try again or continue to the app."
            actionLabel="Try Again"
            onAction={handleRetry}
          />
          <Button
            label="Go to Home"
            variant="outline"
            onPress={handleGoHome}
            className="mt-4 rounded-full"
          />
        </AppContainer>
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer includeSafeArea className="items-center justify-center">
      <Spinner size="large" />
    </ScreenContainer>
  );
}
