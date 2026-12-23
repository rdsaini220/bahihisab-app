import { posQueryKeys } from '@/core/constants/posQueryKeys';
import { useAppMutation, useAppQuery } from '@/core/hooks/useAppQuery';
import type {
  GstSummary,
  Invoice,
  PaymentMode,
  PaymentStatus,
  Purchase,
  SalesSummary,
} from '@/types/pos';

export interface InvoiceListResponse {
  items: Invoice[];
  total: number;
}

export interface CreateInvoicePayload {
  client_sync_id?: string;
  customer_name?: string | null;
  customer_phone?: string | null;
  bill_discount_amount?: string;
  round_to_rupee?: boolean;
  payment_mode: PaymentMode;
  payment_status?: PaymentStatus;
  allow_negative_stock?: boolean;
  items: Array<{
    product_id?: string | null;
    batch_id?: string | null;
    name?: string | null;
    unit?: string;
    qty: string;
    unit_price?: string;
    discount_amount?: string;
    tax_rate?: string;
    inclusive_tax?: boolean;
  }>;
}

export interface SubscriptionCheckoutPayload {
  plan_price_id: string;
  coupon_code?: string | null;
}

export interface SubscriptionCheckoutResponse {
  subscription_id: string;
  payment_id: string;
  gateway: string;
  gateway_order_id: string;
  amount: string;
  gst_amount: string;
  total_paid: string;
  currency: string;
  status: string;
}

export function useInvoices(filters?: { search?: string; limit?: number; offset?: number }) {
  return useAppQuery<InvoiceListResponse>({
    queryKey: posQueryKeys.invoices.list(filters),
    endpoint: '/invoices',
    apiOptions: { params: filters },
    policy: 'list',
  });
}

export function useInvoice(invoiceId?: string) {
  return useAppQuery<Invoice>({
    queryKey: posQueryKeys.invoices.detail(invoiceId ?? ''),
    endpoint: `/invoices/${invoiceId}`,
    policy: 'detail',
    queryOptions: { enabled: Boolean(invoiceId) },
  });
}

export function useCreateInvoice() {
  return useAppMutation<Invoice, CreateInvoicePayload>({
    endpoint: '/invoices',
    method: 'POST',
    idempotent: true,
    invalidateKeys: [posQueryKeys.invoices.all, posQueryKeys.products.all],
    showErrorToast: true,
  });
}

export function useCancelInvoice() {
  return useAppMutation<Invoice, { invoiceId: string }>({
    endpoint: (vars) => `/invoices/${vars.invoiceId}/cancel`,
    method: 'POST',
    invalidateKeys: [posQueryKeys.invoices.all, posQueryKeys.products.all],
    showSuccessToast: true,
    showErrorToast: true,
    successMessage: 'Invoice voided & stock restored',
  });
}

export function useSalesSummary(range: 'today' | 'week' | 'month' = 'today') {
  return useAppQuery<SalesSummary>({
    queryKey: posQueryKeys.reports.summary(range),
    endpoint: '/reports/summary',
    apiOptions: { params: { range } },
    policy: 'realtime',
  });
}

export function useGstSummary(range: 'today' | 'week' | 'month' = 'month') {
  return useAppQuery<GstSummary>({
    queryKey: posQueryKeys.reports.gstSummary(range),
    endpoint: '/reports/gst-summary',
    apiOptions: { params: { range } },
    policy: 'list',
  });
}

export function usePurchases() {
  return useAppQuery<{ items: Purchase[]; total: number }>({
    queryKey: posQueryKeys.purchases.list(),
    endpoint: '/purchases',
    policy: 'list',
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
    ],
    showSuccessToast: true,
    showErrorToast: true,
    successMessage: 'Purchase confirmed & stock updated',
  });
}

export function useSubscriptionPlans() {
  return useAppQuery<Array<Record<string, unknown>>>({
    queryKey: posQueryKeys.subscriptions.plans,
    endpoint: '/subscriptions/plans',
    policy: 'static',
    requireAuth: false,
  });
}

export function useMySubscription() {
  return useAppQuery<Record<string, unknown>>({
    queryKey: posQueryKeys.subscriptions.me,
    endpoint: '/subscriptions/me',
    policy: 'detail',
  });
}

export function useCheckoutSubscription() {
  return useAppMutation<SubscriptionCheckoutResponse, SubscriptionCheckoutPayload>({
    endpoint: '/subscriptions/checkout',
    method: 'POST',
    idempotent: true,
    invalidateKeys: [posQueryKeys.subscriptions.me],
    showErrorToast: true,
  });
}
