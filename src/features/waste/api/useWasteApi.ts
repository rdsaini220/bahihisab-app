import { posQueryKeys } from '@/core/constants/posQueryKeys';
import { useAppMutation, useAppQuery } from '@/core/hooks/useAppQuery';
import type { WasteLog, WasteReason } from '@/types/pos';

export interface WasteCreatePayload {
  product_id: string;
  batch_id?: string | null;
  qty: string;
  reason: WasteReason;
  note?: string | null;
  photo_url?: string | null;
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
      ['pos', 'reports'],
    ],
    showSuccessToast: true,
    showErrorToast: true,
    successMessage: 'Stock loss recorded',
  });
}
