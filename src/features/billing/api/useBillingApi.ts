import { useTranslation } from 'react-i18next';
import { posQueryKeys } from '@/core/constants/posQueryKeys';
import { useAppMutation, useAppQuery } from '@/core/hooks/useAppQuery';
import type { Invoice, PaymentMode, PaymentStatus, VehicleInfo, VehicleSuggestion } from '@/types/pos';

export interface InvoiceFilterSummary {
  count: number;
  total_amount: string;
  paid_amount: string;
  due_amount: string;
}

export interface InvoiceListResponse {
  items: Invoice[];
  total: number;
  summary?: InvoiceFilterSummary | null;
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
  doc_type?: 'bill' | 'estimate' | 'sales_return';
  price_tier?: 'retail' | 'wholesale';
  party_id?: string | null;
  paid_amount?: string;
  due_date?: string | null;
  promised_date?: string | null;
  valid_until?: string | null;
  vehicle_info?: VehicleInfo | null;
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

export function useInvoices(
  filters?: {
    search?: string;
    doc_type?: 'bill' | 'estimate' | 'sales_return';
    payment_status?: PaymentStatus;
    payment_mode?: PaymentMode;
    party_id?: string;
    date_from?: string;
    date_to?: string;
    limit?: number;
    offset?: number;
  },
  enabled = true
) {
  return useAppQuery<InvoiceListResponse>({
    queryKey: posQueryKeys.invoices.list(filters),
    endpoint: '/invoices',
    apiOptions: { params: filters },
    policy: 'realtime',
    refreshOnFocus: true,
    queryOptions: { enabled },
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
  return useAppMutation<
    Invoice,
    {
      invoiceId: string;
      payment_status: PaymentStatus;
      payment_mode?: PaymentMode;
      customer_name?: string | null;
      customer_phone?: string | null;
      paid_amount?: string;
      vehicle_info?: VehicleInfo | null;
    }
  >({
    endpoint: (vars) => `/invoices/${vars.invoiceId}/payment-status`,
    method: 'PATCH',
    invalidateKeys: [posQueryKeys.invoices.all, posQueryKeys.parties.all, ['pos', 'reports']],
    showSuccessToast: true,
    showErrorToast: true,
    successMessage: 'Bill updated',
  });
}

export function useConvertEstimateToBill() {
  const { t } = useTranslation();
  return useAppMutation<Invoice, { invoiceId: string; payment_mode?: PaymentMode }>({
    endpoint: (vars) =>
      `/invoices/${vars.invoiceId}/convert-to-bill?payment_mode=${vars.payment_mode ?? 'upi'}`,
    method: 'POST',
    invalidateKeys: [
      posQueryKeys.invoices.all,
      posQueryKeys.products.all,
      posQueryKeys.parties.all,
      ['pos', 'reports'],
    ],
    showSuccessToast: true,
    showErrorToast: true,
    successMessage: t('billing.quoteConvertedToast'),
  });
}

export function useVehicleLookup(query: string) {
  const clean = query.trim();
  return useAppQuery<VehicleSuggestion[]>({
    queryKey: ['pos', 'vehicles', 'lookup', clean],
    endpoint: '/invoices/vehicles/lookup',
    apiOptions: { params: { q: clean, limit: 5 } },
    policy: 'realtime',
    queryOptions: { enabled: clean.length >= 3 },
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
