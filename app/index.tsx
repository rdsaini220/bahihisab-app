import React, { useCallback, useState } from 'react';
import { Redirect } from 'expo-router';
import { SplashScreen } from '@/components/ui/organisms/SplashScreen';
import { useAuthStore } from '@/core/store/auth.store';
import { useShopStore } from '@/core/store/shop.store';
import { routes } from '@/core/navigation/routes';

export default function Index() {
  const [ready, setReady] = useState(false);
  const { userToken, hasSeenOnboarding, isHydrated } = useAuthStore();
  const activeShop = useShopStore((s) => s.activeShop);
  const handleSplashFinish = useCallback(() => setReady(true), []);

  if (!isHydrated || !ready) {
    return <SplashScreen duration={350} onFinish={handleSplashFinish} />;
  }

  if (!hasSeenOnboarding) {
    return <Redirect href={routes.auth.onboarding} />;
  }

  if (!userToken) {
    return <Redirect href={routes.auth.login} />;
  }

  if (!activeShop) {
    return <Redirect href={routes.auth.shopSetup} />;
  }

  return <Redirect href={routes.tabs.home} />;
}
