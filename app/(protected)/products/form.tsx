import React from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { routes } from '@/core/navigation/routes';
import { AddProductScreen } from '@/features/products/screens/AddProductScreen';

export default function ProductFormRoute() {
  const router = useRouter();
  const { productId, barcode } = useLocalSearchParams<{ productId?: string; barcode?: string }>();
  return (
    <AddProductScreen
      productId={productId}
      initialBarcode={barcode ?? ''}
      onSaved={() => (router.canGoBack() ? router.back() : router.replace(routes.tabs.stock))}
    />
  );
}
