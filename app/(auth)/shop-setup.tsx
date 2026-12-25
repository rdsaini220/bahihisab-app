import React from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { routes } from '@/core/navigation/routes';
import { ShopSetupScreen } from '@/features/shop/screens/ShopSetupScreen';

export default function ShopSetupRoute() {
  const router = useRouter();
  const params = useLocalSearchParams<{ mode?: string }>();
  const mode = params.mode === 'create' ? 'create' : 'onboarding';
  return (
    <ShopSetupScreen
      mode={mode}
      onComplete={() => router.replace(routes.tabs.home)}
    />
  );
}
