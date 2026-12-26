import React from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { routes } from '@/core/navigation/routes';
import { PurchaseHistoryScreen } from '@/features/purchases/screens/PurchaseHistoryScreen';

export default function PurchasesIndexRoute() {
  const router = useRouter();
  const params = useLocalSearchParams<{ date_from?: string; date_to?: string }>();
  return (
    <PurchaseHistoryScreen
      initialDateFrom={typeof params.date_from === 'string' ? params.date_from : undefined}
      initialDateTo={typeof params.date_to === 'string' ? params.date_to : undefined}
      onBack={() => router.back()}
      onScanNewPurchase={() => router.push(routes.purchases.ocr())}
      onSelectPurchase={(purchaseId) => router.push(routes.purchases.detail(purchaseId))}
      onPaySupplier={(purchase) => {
        if (!purchase.party_id) return;
        router.push(
          routes.udhar.recordPayment({
            partyId: purchase.party_id,
            partyName: purchase.supplier_name ?? 'Supplier',
            direction: 'out',
            currentDue: String(purchase.due_amount ?? purchase.total_amount),
            phone: purchase.supplier_phone ?? undefined,
            purchaseId: purchase.id,
          })
        );
      }}
    />
  );
}
