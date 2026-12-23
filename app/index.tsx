import React, { useCallback, useState } from 'react';
import { Redirect } from 'expo-router';
import { SplashScreen } from '@/components/ui/organisms/SplashScreen';
import { useAuthStore } from '@/core/store/auth.store';
import { routes } from '@/core/navigation/routes';
import { useShareIntentContext } from 'expo-share-intent';

export default function Index() {
  const [ready, setReady] = useState(false);
  const { userToken, hasSeenOnboarding, isHydrated } = useAuthStore();
  const { hasShareIntent } = useShareIntentContext();
  const handleSplashFinish = useCallback(() => setReady(true), []);

  // Keep the same splash mounted while storage hydrates and a brief entrance plays.
  if (!isHydrated || !ready) {
    return <SplashScreen duration={350} onFinish={handleSplashFinish} />;
  }

  if (!hasSeenOnboarding) {
    return <Redirect href={routes.auth.onboarding} />;
  }

  if (!userToken) {
    return <Redirect href={routes.auth.login} />;
  }

  // Let useGlobalShareIntent choose the destination while retaining the branded screen.
  if (hasShareIntent) {
    return <SplashScreen duration={350} onFinish={handleSplashFinish} />;
  }

  return <Redirect href={routes.tabs.home} />;
}
