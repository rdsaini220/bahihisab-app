import React from 'react';
import { useRouter } from 'expo-router';
import { routes } from '@/core/navigation/routes';
import { EstimatesReturnsScreen } from '@/features/billing/screens/EstimatesReturnsScreen';

export default function EstimatesReturnsRoute() {
  const router = useRouter();
  return (
    <EstimatesReturnsScreen
      onBack={() => router.back()}
      onOpenInvoice={(invoiceId) => router.push(routes.billing.checkout({ invoiceId }))}
      onCreateNewEstimate={() => router.push(routes.billing.scan)}
    />
  );
}
