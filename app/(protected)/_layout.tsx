import React, { useEffect } from 'react';
import { Stack, Redirect, useNavigationContainerRef, useRouter } from 'expo-router';
import NetInfo from '@react-native-community/netinfo';
import { AppState } from 'react-native';
import { useAuthStore } from '@/core/store/auth.store';
import { useShopStore } from '@/core/store/shop.store';
import { useShortcutStore } from '@/core/store/shortcut.store';
import { resolveAppShortcutTarget } from '@/core/navigation/appShortcuts';
import {
  safeNavigateWithRetry,
  waitUntilNavigationReady,
} from '@/core/navigation/safeNavigate';
import { runPosSync } from '@/core/sync/syncEngine';
import { SplashScreen } from '@/components/ui/organisms/SplashScreen';
import { routes } from '@/core/navigation/routes';
import { STACK_SCREEN_OPTIONS } from '@/core/navigation/stackOptions';

export default function ProtectedLayout() {
  const router = useRouter();
  const navigationRef = useNavigationContainerRef();
  const { userToken, isHydrated } = useAuthStore();
  const activeShop = useShopStore((s) => s.activeShop);
  const pendingAction = useShortcutStore((s) => s.pendingAction);
  const setPendingAction = useShortcutStore((s) => s.setPendingAction);

  // Trigger offline sync on reconnect and foreground resume
  useEffect(() => {
    if (!userToken || !activeShop?.id) return;

    const unsubscribeNet = NetInfo.addEventListener((state) => {
      if (state.isConnected && state.isInternetReachable !== false) {
        void runPosSync();
      }
    });

    const appStateSub = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') {
        void runPosSync();
      }
    });

    return () => {
      unsubscribeNet();
      appStateSub.remove();
    };
  }, [userToken, activeShop?.id]);

  // Dispatch any pending home-screen shortcut after auth
  useEffect(() => {
    if (!isHydrated || !userToken || !activeShop || !pendingAction) return;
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
        // Preserve pendingAction for retry
      }
    };

    void dispatchPendingShortcut();

    return () => {
      active = false;
    };
  }, [activeShop, isHydrated, navigationRef, pendingAction, router, setPendingAction, userToken]);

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

  if (!activeShop) {
    return (
      <>
        <Stack screenOptions={STACK_SCREEN_OPTIONS} />
        <Redirect href={routes.auth.shopSetup} />
      </>
    );
  }

  return (
    <Stack screenOptions={STACK_SCREEN_OPTIONS}>
      <Stack.Screen name="billing/quick-add" options={{ presentation: 'modal' }} />
      <Stack.Screen
        name="udhar/record-payment"
        options={{ presentation: 'transparentModal', animation: 'fade' }}
      />
      <Stack.Screen name="modal/search" options={{ presentation: 'modal' }} />
      <Stack.Screen name="modal/filters" options={{ presentation: 'modal' }} />
    </Stack>
  );
}
