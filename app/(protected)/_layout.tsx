import React, { useEffect } from 'react';
import { Stack, Redirect, useNavigationContainerRef, useRouter } from 'expo-router';
import { useAuthStore } from '@/core/store/auth.store';
import { useShortcutStore } from '@/core/store/shortcut.store';
import { resolveAppShortcutTarget } from '@/core/navigation/appShortcuts';
import {
  safeNavigateWithRetry,
  waitUntilNavigationReady,
} from '@/core/navigation/safeNavigate';
import { SplashScreen } from '@/components/ui/organisms/SplashScreen';
import { routes } from '@/core/navigation/routes';
import { STACK_SCREEN_OPTIONS } from '@/core/navigation/stackOptions';

export default function ProtectedLayout() {
  const router = useRouter();
  const navigationRef = useNavigationContainerRef();
  const { userToken, isHydrated } = useAuthStore();
  const pendingAction = useShortcutStore((s) => s.pendingAction);
  const setPendingAction = useShortcutStore((s) => s.setPendingAction);

  useEffect(() => {
    if (!isHydrated || !userToken || !pendingAction) return;
    let active = true;

    const dispatchPendingShortcut = async () => {
      const checkActive = () => active;
      const isReady = await waitUntilNavigationReady(
        () => navigationRef.isReady(),
        10000,
        60,
        checkActive
      );
      if (!active || !isReady) return;

      const actionToOpen = useShortcutStore.getState().pendingAction;
      if (!actionToOpen) return;

      try {
        const navigated = await safeNavigateWithRetry(
          () => router.push(resolveAppShortcutTarget(actionToOpen)),
          20,
          100,
          checkActive
        );
        if (navigated && useShortcutStore.getState().pendingAction === actionToOpen) {
          setPendingAction(null);
        }
      } catch {
        // Keep pendingAction intact so navigation errors do not silently drop the shortcut
      }
    };

    void dispatchPendingShortcut();

    return () => {
      active = false;
    };
  }, [isHydrated, navigationRef, pendingAction, router, setPendingAction, userToken]);

  if (!isHydrated) {
    return <SplashScreen onFinish={() => {}} />;
  }

  if (!userToken) {
    return (
      <>
        <Stack screenOptions={STACK_SCREEN_OPTIONS} />
        <Redirect href={routes.auth.login} />
      </>
    );
  }

  return (
    <Stack screenOptions={STACK_SCREEN_OPTIONS}>
      <Stack.Screen name="modal/search" options={{ presentation: 'modal' }} />
      <Stack.Screen name="modal/filters" options={{ presentation: 'modal' }} />
      <Stack.Screen name="modal/member-select" options={{ presentation: 'modal' }} />
    </Stack>
  );
}
