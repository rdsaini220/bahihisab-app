import React from 'react';
import { useRouter } from 'expo-router';
import { routes } from '@/core/navigation/routes';
import { ScanSupplierQrScreen } from '@/features/smart-qr/screens/ScanSupplierQrScreen';

export default function ScanSupplierQrRoute() {
  const router = useRouter();
  return (
    <ScanSupplierQrScreen
      onImported={() => (router.canGoBack() ? router.back() : router.replace(routes.tabs.stock))}
    />
  );
}
