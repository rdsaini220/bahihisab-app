import { posQueryKeys } from '@/core/constants/posQueryKeys';
import { useAppQuery } from '@/core/hooks/useAppQuery';

export interface InventoryAlertProduct {
  product_id: string;
  id?: string;
  name: string;
  barcode?: string | null;
  unit: string;
  stock_qty: string;
  low_stock_threshold: string;
  purchase_price?: string;
}

export interface ExpiringBatchAlert {
  batch_id: string;
  product_id: string;
  product_name: string;
  batch_number?: string | null;
  expiry_date: string;
  days_remaining: number;
  qty_available: string;
  purchase_price?: string;
}

export interface InventoryAlertsResponse {
  expiring?: ExpiringBatchAlert[];
  expiring_soon?: ExpiringBatchAlert[];
  out_of_stock: InventoryAlertProduct[];
  low_stock: InventoryAlertProduct[];
  negative_count?: number;
}

export function useInventoryAlerts(enabled = true) {
  return useAppQuery<InventoryAlertsResponse>({
    queryKey: posQueryKeys.inventory.alerts,
    endpoint: '/inventory/alerts',
    policy: 'realtime',
    queryOptions: { enabled },
  });
}
