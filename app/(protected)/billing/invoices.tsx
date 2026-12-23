import React from 'react';
import { useRouter } from 'expo-router';
import { routes } from '@/core/navigation/routes';
import { AllInvoicesScreen } from '@/features/billing/screens/AllInvoicesScreen';

export default function AllInvoicesRoute() {
  const router = useRouter();
  return (
    <AllInvoicesScreen
      onSelectInvoice={(invoiceId) => router.push(routes.billing.checkout({ invoiceId }))}
    />
  );
}
