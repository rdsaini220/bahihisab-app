import React, { useCallback } from 'react';
import { useRouter } from 'expo-router';
import { routes } from '@/core/navigation/routes';
import { HomeDashboardScreen, type HomeQuickAction } from '@/features/home/screens/HomeDashboardScreen';

export default function HomeTabRoute() {
  const router = useRouter();

  const handleQuickAction = useCallback(
    (action: HomeQuickAction) => {
      switch (action) {
        case 'ocr':
          router.push(routes.purchases.ocr());
          break;
        case 'add_product':
          router.push(routes.products.form());
          break;
        case 'estimate':
          router.push(routes.billing.estimatesReturns);
          break;
        case 'expense':
          router.push(routes.expenses.open({ tab: 'expenses', addExpense: '1' }));
          break;
        case 'galla':
          router.push(routes.expenses.open({ tab: 'galla' }));
          break;
        case 'notifications':
          router.push(routes.notifications);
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
