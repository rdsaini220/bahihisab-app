import React from 'react';
import { useRouter } from 'expo-router';
import { routes } from '@/core/navigation/routes';
import { StockAlertsScreen } from '@/features/inventory/screens/StockAlertsScreen';

export default function StockAlertsRoute() {
  const router = useRouter();
  return (
    <StockAlertsScreen
      onMoveToWaste={(product) =>
        router.push(
          routes.waste.entry({
            productId: product.id,
            productName: product.name,
            unitCost: product.unitCost,
          })
        )
      }
      onRestock={(productId) => router.push(routes.products.form({ productId }))}
    />
  );
}
