import React from 'react';
import { useRouter } from 'expo-router';
import { routes } from '@/core/navigation/routes';
import { ShopProfileScreen } from '@/features/shop/screens/ShopProfileScreen';

export default function ShopProfileRoute() {
  const router = useRouter();
  return (
    <ShopProfileScreen
      onSaved={() => (router.canGoBack() ? router.back() : router.replace(routes.tabs.settings))}
    />
  );
}
