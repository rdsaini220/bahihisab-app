import React from 'react';
import { useRouter } from 'expo-router';
import { routes } from '@/core/navigation/routes';
import { PurchaseOcrScreen } from '@/features/purchases/screens/PurchaseOcrScreen';

export default function PurchaseOcrRoute() {
  const router = useRouter();
  return (
    <PurchaseOcrScreen
      onConfirmed={() => (router.canGoBack() ? router.back() : router.replace(routes.tabs.stock))}
    />
  );
}
