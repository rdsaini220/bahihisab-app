import { useAppQuery } from '@/core/hooks/useAppQuery';

export interface PublicQRInvoiceResponse {
  schema_version: string;
  short_token: string;
  scan_count: number;
  payload: Record<string, unknown>;
}

export function usePublicQrInvoice(shortToken?: string) {
  const token = shortToken?.trim() ?? '';
  return useAppQuery<PublicQRInvoiceResponse>({
    queryKey: ['pos', 'smart-qr', token],
    endpoint: `/invoices/qr/${encodeURIComponent(token)}`,
    policy: 'detail',
    requireAuth: false,
    queryOptions: { enabled: Boolean(token) },
  });
}
