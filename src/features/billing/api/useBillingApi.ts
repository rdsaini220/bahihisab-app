import { posQueryKeys } from '@/core/constants/posQueryKeys';
import { useAppMutation, useAppQuery } from '@/core/hooks/useAppQuery';
import type { Invoice, PaymentMode, PaymentStatus } from '@/types/pos';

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
    invalidateKeys: [posQueryKeys.invoices.all, posQueryKeys.products.all, ['pos', 'reports']],
    showErrorToast: true,
  });
}

export function useUpdatePaymentStatus() {
  return useAppMutation<Invoice, { invoiceId: string; payment_status: PaymentStatus }>({
    endpoint: (vars) => `/invoices/${vars.invoiceId}/payment-status`,
    method: 'PATCH',
    invalidateKeys: [posQueryKeys.invoices.all, ['pos', 'reports']],
    showSuccessToast: true,
    showErrorToast: true,
    successMessage: 'Payment status updated',
  });
}

export function useCancelInvoice() {
  return useAppMutation<Invoice, { invoiceId: string }>({
    endpoint: (vars) => `/invoices/${vars.invoiceId}/cancel`,
    method: 'POST',
    invalidateKeys: [
      posQueryKeys.invoices.all,
      posQueryKeys.products.all,
      posQueryKeys.inventory.alerts,
      ['pos', 'reports'],
    ],
    showSuccessToast: true,
    showErrorToast: true,
    successMessage: 'Invoice voided & stock restored',
  });
}
