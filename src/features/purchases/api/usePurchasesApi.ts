import { posQueryKeys } from '@/core/constants/posQueryKeys';
import { useAppMutation, useAppQuery } from '@/core/hooks/useAppQuery';
import type { Purchase } from '@/types/pos';

export interface CreatePurchasePayload {
  supplier_name?: string | null;
  invoice_number?: string | null;
  invoice_date?: string | null;
  total_amount?: string;
  items: Array<{
    product_id?: string | null;
    name: string;
    barcode?: string | null;
    qty: string;
    buy_price: string;
    mrp?: string | null;
    tax_rate?: string;
    batch_number?: string | null;
    expiry_date?: string | null;
  }>;
}

export interface PurchaseFilterSummary {
  count: number;
  total_amount: string;
  paid_amount: string;
  due_amount: string;
  returns_total: string;
}

export function usePurchases(filters?: {
  status?: 'all' | 'unpaid' | 'returns';
  party_id?: string;
  search?: string;
  date_from?: string;
  date_to?: string;
  limit?: number;
  offset?: number;
}) {
  return useAppQuery<{
    items: Purchase[];
    total: number;
    summary?: PurchaseFilterSummary | null;
  }>({
    queryKey: posQueryKeys.purchases.list(filters),
    endpoint: '/purchases',
    apiOptions: { params: filters },
    policy: 'realtime',
    refreshOnFocus: true,
  });
}

export function usePurchase(purchaseId?: string) {
  return useAppQuery<Purchase>({
    queryKey: posQueryKeys.purchases.detail(purchaseId ?? ''),
    endpoint: `/purchases/${purchaseId}`,
    policy: 'detail',
    queryOptions: { enabled: Boolean(purchaseId) },
  });
}

export function useCreatePurchase() {
  return useAppMutation<Purchase, CreatePurchasePayload>({
    endpoint: '/purchases',
    method: 'POST',
    invalidateKeys: [posQueryKeys.purchases.all],
    showSuccessToast: true,
    showErrorToast: true,
    successMessage: 'Purchase draft saved',
  });
}

export function useConfirmPurchase() {
  return useAppMutation<Purchase, { purchaseId: string }>({
    endpoint: (vars) => `/purchases/${vars.purchaseId}/confirm`,
    method: 'POST',
    invalidateKeys: [
      posQueryKeys.purchases.all,
      posQueryKeys.products.all,
      posQueryKeys.inventory.alerts,
      ['pos', 'reports'],
    ],
    showSuccessToast: true,
    showErrorToast: true,
    successMessage: 'Purchase confirmed & stock updated',
  });
}
