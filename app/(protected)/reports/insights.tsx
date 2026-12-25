import React from 'react';
import { useRouter } from 'expo-router';
import { routes } from '@/core/navigation/routes';
import { SmartInsightsScreen } from '@/features/reports/screens/SmartInsightsScreen';

export default function SmartInsightsRoute() {
  const router = useRouter();
  return (
    <SmartInsightsScreen
      onBack={() => router.back()}
      onOpenStockAlerts={() => router.push(routes.products.alerts())}
    />
  );
}
