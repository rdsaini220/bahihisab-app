import React, { useCallback } from 'react';
import { useRouter } from 'expo-router';
import { routes } from '@/core/navigation/routes';
import { HomeDashboardScreen } from '@/features/home/screens/HomeDashboardScreen';

export default function HomeTabRoute() {
  const router = useRouter();

  const handleQuickAction = useCallback(
    (action: 'ocr' | 'add_product' | 'alerts' | 'waste' | 'reports' | 'designer') => {
      switch (action) {
        case 'ocr':
          router.push(routes.purchases.ocr());
          break;
        case 'add_product':
          router.push(routes.products.form());
          break;
        case 'alerts':
          router.push(routes.products.alerts());
          break;
        case 'waste':
          router.push(routes.waste.entry());
          break;
        case 'reports':
          router.navigate(routes.tabs.reports);
          break;
        case 'designer':
          router.push(routes.settings.designer);
          break;
      }
    },
    [router]
  );

  return (
    <HomeDashboardScreen
      onScanPress={() => router.push(routes.billing.scan)}
      onQuickAction={handleQuickAction}
      onInvoicePress={(invoiceId) => router.push(routes.billing.checkout({ invoiceId }))}
      onViewAllInvoices={() => router.push(routes.billing.invoices)}
    />
  );
}
