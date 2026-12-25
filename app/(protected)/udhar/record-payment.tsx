import React from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { RecordPaymentModal } from '@/features/udhar/screens/RecordPaymentModal';

export default function RecordPaymentRoute() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    partyId: string;
    partyName?: string;
    direction?: 'in' | 'out';
    currentDue?: string;
    phone?: string;
    invoiceId?: string;
    purchaseId?: string;
  }>();

  const dueNum = Number(params.currentDue ?? 0);

  return (
    <RecordPaymentModal
      partyId={String(params.partyId ?? '')}
      partyName={params.partyName ?? 'Party'}
      direction={params.direction === 'out' ? 'out' : 'in'}
      currentDue={Number.isFinite(dueNum) ? dueNum : 0}
      phone={params.phone || null}
      invoiceId={params.invoiceId || undefined}
      purchaseId={params.purchaseId || undefined}
      onClose={() => router.back()}
    />
  );
}
