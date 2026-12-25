import React from 'react';
import { useRouter } from 'expo-router';
import { routes } from '@/core/navigation/routes';
import { BarcodeScannerCartScreen } from '@/features/billing/screens/BarcodeScannerCartScreen';

export default function ScanBillingRoute() {
  const router = useRouter();

  return (
    <BarcodeScannerCartScreen
      onBack={() => (router.canGoBack() ? router.back() : router.replace(routes.tabs.home))}
      onOpenQuickAdd={() => router.push(routes.billing.quickAdd)}
      onCheckoutCreated={(invoiceId) =>
        router.replace(routes.billing.checkout({ invoiceId }))
      }
      onAddProductWithBarcode={(barcode) =>
        router.push(routes.products.form({ barcode }))
      }
      onOpenSupplierQr={() => router.push(routes.qr.scan)}
    />
  );
}
