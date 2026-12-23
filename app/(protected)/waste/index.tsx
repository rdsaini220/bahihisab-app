import React from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { routes } from '@/core/navigation/routes';
import { WasteEntryScreen } from '@/features/waste/screens/WasteEntryScreen';

export default function WasteEntryRoute() {
  const router = useRouter();
  const { productId, productName, unitCost } = useLocalSearchParams<{
    productId?: string;
    productName?: string;
    unitCost?: string;
  }>();

  return (
    <WasteEntryScreen
      productId={productId ?? ''}
      productName={productName ?? 'Select Product'}
      unitCost={unitCost ?? '0.00'}
      onSaved={() => (router.canGoBack() ? router.back() : router.replace(routes.tabs.stock))}
    />
  );
}
