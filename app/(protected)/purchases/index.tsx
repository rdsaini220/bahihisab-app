import React from 'react';
import { useRouter } from 'expo-router';
import { routes } from '@/core/navigation/routes';
import { PurchaseHistoryScreen } from '@/features/purchases/screens/PurchaseHistoryScreen';

export default function PurchasesIndexRoute() {
  const router = useRouter();
  return (
    <PurchaseHistoryScreen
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
