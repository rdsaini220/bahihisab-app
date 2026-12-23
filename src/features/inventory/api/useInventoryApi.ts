import { posQueryKeys } from '@/core/constants/posQueryKeys';
import { useAppQuery } from '@/core/hooks/useAppQuery';
import type { Product } from '@/types/pos';

export interface InventoryAlertsResponse {
  expiring_soon: Array<Record<string, unknown>>;
  out_of_stock: Product[];
  low_stock: Product[];
}

export function useInventoryAlerts() {
  return useAppQuery<InventoryAlertsResponse>({
    queryKey: posQueryKeys.inventory.alerts,
    endpoint: '/inventory/alerts',
    policy: 'realtime',
  });
}
