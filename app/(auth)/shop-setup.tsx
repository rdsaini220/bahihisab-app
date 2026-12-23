import React from 'react';
import { useRouter } from 'expo-router';
import { routes } from '@/core/navigation/routes';
import { ShopSetupScreen } from '@/features/shop/screens/ShopSetupScreen';

export default function ShopSetupRoute() {
  const router = useRouter();
  return <ShopSetupScreen onComplete={() => router.replace(routes.tabs.home)} />;
}
