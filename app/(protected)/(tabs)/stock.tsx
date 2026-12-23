import React from 'react';
import { useRouter } from 'expo-router';
import { routes } from '@/core/navigation/routes';
import { StockHubScreen } from '@/features/products/screens/StockHubScreen';

export default function StockTabRoute() {
  const router = useRouter();

  return (
    <StockHubScreen
      onAddProduct={() => router.push(routes.products.form())}
      onScanBarcode={() => router.push(routes.billing.scan)}
      onSelectProduct={(productId) => router.push(routes.products.form({ productId }))}
    />
  );
}
