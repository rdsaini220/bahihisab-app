import React from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { routes } from '@/core/navigation/routes';
import { PartyStatementScreen } from '@/features/udhar/screens/PartyStatementScreen';

export default function PartyDetailRoute() {
  const router = useRouter();
  const { partyId } = useLocalSearchParams<{ partyId: string }>();

  return (
    <PartyStatementScreen
      partyId={String(partyId ?? '')}
      onBack={() => router.back()}
      onRecordPayment={(params) =>
        router.push(
          routes.udhar.recordPayment({
            partyId: params.partyId,
            partyName: params.partyName,
            direction: params.direction,
            currentDue: params.currentDue,
            phone: params.phone ?? undefined,
          })
        )
      }
    />
  );
}
