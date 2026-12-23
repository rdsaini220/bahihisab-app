import { posQueryKeys } from '@/core/constants/posQueryKeys';
import { useAppMutation, useAppQuery } from '@/core/hooks/useAppQuery';
import type { Product, WasteLog, WasteReason } from '@/types/pos';

export interface ProductListResponse {
  items: Product[];
  total: number;
}

export interface ProductCreatePayload {
  name: string;
  barcode?: string | null;
  sku?: string | null;
  category?: string | null;
  unit?: string;
  is_loose_item?: boolean;
  purchase_price?: string;
  selling_price: string;
  mrp?: string | null;
  tax_rate?: string;
  opening_stock?: string;
  low_stock_threshold?: string;
  metadata_json?: Record<string, unknown>;
}

export interface WasteCreatePayload {
  product_id: string;
  batch_id?: string | null;
  qty: string;
  reason: WasteReason;
  note?: string | null;
  photo_url?: string | null;
}

export interface InventoryAlertsResponse {
  expiring_soon: Array<Record<string, unknown>>;
  out_of_stock: Product[];
  low_stock: Product[];
}

export function useProducts(filters?: { search?: string; filter?: string }) {
  return useAppQuery<ProductListResponse>({
    queryKey: posQueryKeys.products.list(filters),
    endpoint: '/products',
    apiOptions: { params: filters },
    policy: 'list',
  });
}

export function useProduct(productId?: string) {
  return useAppQuery<Product>({
    queryKey: posQueryKeys.products.detail(productId ?? ''),
    endpoint: `/products/${productId}`,
    policy: 'detail',
    queryOptions: { enabled: Boolean(productId) },
  });
}

export function useCreateProduct() {
  return useAppMutation<Product, ProductCreatePayload>({
    endpoint: '/products',
    method: 'POST',
    invalidateKeys: [posQueryKeys.products.all, posQueryKeys.inventory.alerts],
    showSuccessToast: true,
    showErrorToast: true,
    successMessage: 'Product saved',
  });
}

export function useUpdateProduct(productId: string) {
  return useAppMutation<Product, Partial<ProductCreatePayload>>({
    endpoint: `/products/${productId}`,
    method: 'PATCH',
    invalidateKeys: [
      posQueryKeys.products.all,
      posQueryKeys.products.detail(productId),
      posQueryKeys.inventory.alerts,
    ],
    showSuccessToast: true,
    showErrorToast: true,
    successMessage: 'Product updated',
  });
}

export function useInventoryAlerts() {
  return useAppQuery<InventoryAlertsResponse>({
    queryKey: posQueryKeys.inventory.alerts,
    endpoint: '/inventory/alerts',
    policy: 'realtime',
  });
}

export function useWasteLogs() {
  return useAppQuery<{ items: WasteLog[]; total: number; total_loss_amount: string }>({
    queryKey: posQueryKeys.wasteLogs.list(),
    endpoint: '/waste-logs',
    policy: 'list',
  });
}

export function useCreateWasteLog() {
  return useAppMutation<WasteLog, WasteCreatePayload>({
    endpoint: '/waste-logs',
    method: 'POST',
    invalidateKeys: [
      posQueryKeys.wasteLogs.all,
      posQueryKeys.products.all,
      posQueryKeys.inventory.alerts,
    ],
    showSuccessToast: true,
    showErrorToast: true,
    successMessage: 'Stock loss recorded',
  });
}
