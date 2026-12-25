import React from 'react';
import { useRouter } from 'expo-router';
import { routes } from '@/core/navigation/routes';
import { UdharPartiesScreen } from '@/features/udhar/screens/UdharPartiesScreen';

export default function UdharTabRoute() {
  const router = useRouter();

  return (
    <UdharPartiesScreen
      onOpenParty={(partyId) => router.push(routes.udhar.detail(partyId))}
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
