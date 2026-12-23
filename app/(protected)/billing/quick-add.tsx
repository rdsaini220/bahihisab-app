import React from 'react';
import { useRouter } from 'expo-router';
import { routes } from '@/core/navigation/routes';
import { QuickAddModal } from '@/features/billing/screens/QuickAddModal';

export default function QuickAddRoute() {
  const router = useRouter();
  return (
    <QuickAddModal
      onClose={() => (router.canGoBack() ? router.back() : router.replace(routes.billing.scan))}
    />
  );
}
