import { posQueryKeys } from '@/core/constants/posQueryKeys';
import { useAppMutation } from '@/core/hooks/useAppQuery';
import type { InvoiceConfig, Shop } from '@/types/pos';

export function useUpdateInvoiceConfig() {
  return useAppMutation<Shop, InvoiceConfig>({
    endpoint: '/shops/me/invoice-config',
    method: 'PATCH',
    invalidateKeys: [posQueryKeys.shop.me, posQueryKeys.shop.invoiceConfig],
    showSuccessToast: true,
    showErrorToast: true,
    successMessage: 'Invoice design saved',
  });
}
