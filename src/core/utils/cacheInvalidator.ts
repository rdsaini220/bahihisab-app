import { QueryClient } from '@tanstack/react-query';
import { posQueryKeys } from '@/core/constants/posQueryKeys';
import { logger } from '@/core/lib/logger';

export type InvalidationEvent =
  | 'INVOICE_CREATED'
  | 'INVOICE_CANCELLED'
  | 'PRODUCT_UPDATED'
  | 'PURCHASE_CONFIRMED'
  | 'WASTE_LOGGED'
  | 'INVENTORY_ALERT'
  | 'SUBSCRIPTION_UPDATED'
  | 'SHOP_UPDATED'
  | 'SYNC_REQUIRED';

export interface InvalidationPayload {
  type?: InvalidationEvent | string;
  invoice_id?: string;
  product_id?: string;
  purchase_id?: string;
  [key: string]: unknown;
}

/**
 * Centralized POS FCM Cache Invalidator.
 * Triggered by foreground/background push notifications to refresh React Query caches.
 */
export const processGlobalCacheInvalidation = (
  queryClient: QueryClient,
  data: InvalidationPayload
) => {
  const normalizedEvent = String(data.type ?? data.eventType ?? '').toUpperCase().trim();

  logger.info(`[Cache Invalidator] Processing event: ${normalizedEvent}`);

  queryClient.invalidateQueries({ queryKey: ['notifications'] });

  switch (normalizedEvent) {
    case 'INVOICE_CREATED':
    case 'INVOICE_CANCELLED':
      queryClient.invalidateQueries({ queryKey: posQueryKeys.invoices.all });
      queryClient.invalidateQueries({ queryKey: posQueryKeys.products.all });
      queryClient.invalidateQueries({ queryKey: posQueryKeys.inventory.alerts });
      queryClient.invalidateQueries({ queryKey: ['pos', 'reports'] });
      break;

    case 'PRODUCT_UPDATED':
    case 'WASTE_LOGGED':
    case 'INVENTORY_ALERT':
      queryClient.invalidateQueries({ queryKey: posQueryKeys.products.all });
      queryClient.invalidateQueries({ queryKey: posQueryKeys.inventory.alerts });
      queryClient.invalidateQueries({ queryKey: posQueryKeys.wasteLogs.all });
      break;

    case 'PURCHASE_CONFIRMED':
      queryClient.invalidateQueries({ queryKey: posQueryKeys.purchases.all });
      queryClient.invalidateQueries({ queryKey: posQueryKeys.products.all });
      queryClient.invalidateQueries({ queryKey: posQueryKeys.inventory.alerts });
      break;

    case 'SUBSCRIPTION_UPDATED':
      queryClient.invalidateQueries({ queryKey: posQueryKeys.subscriptions.me });
      queryClient.invalidateQueries({ queryKey: posQueryKeys.shop.me });
      break;

    case 'SHOP_UPDATED':
      queryClient.invalidateQueries({ queryKey: posQueryKeys.shop.me });
      queryClient.invalidateQueries({ queryKey: posQueryKeys.shop.members });
      break;

    case 'SYNC_REQUIRED':
      queryClient.invalidateQueries({ queryKey: ['pos'] });
      break;

    default:
      break;
  }
};
