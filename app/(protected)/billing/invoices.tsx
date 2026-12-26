import React from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { routes } from '@/core/navigation/routes';
import { AllInvoicesScreen } from '@/features/billing/screens/AllInvoicesScreen';

export default function AllInvoicesRoute() {
  const router = useRouter();
  const params = useLocalSearchParams<{ date_from?: string; date_to?: string }>();
  return (
    <AllInvoicesScreen
      initialDateFrom={typeof params.date_from === 'string' ? params.date_from : undefined}
      initialDateTo={typeof params.date_to === 'string' ? params.date_to : undefined}
      onSelectInvoice={(invoiceId) => router.push(routes.billing.detail(invoiceId))}
    />
  );
}
