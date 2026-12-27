import { posQueryKeys } from '@/core/constants/posQueryKeys';
import { useAppMutation, useAppQuery } from '@/core/hooks/useAppQuery';
import type {
  ExpenseCategory,
  ExpenseCreatePayload,
  ExpenseListResponse,
  ExpenseRange,
  GallaClosePayload,
  GallaOpenPayload,
  GallaStatusResponse,
  ShopExpenseItem,
} from '../types';

export function useExpenses(
  range: ExpenseRange = 'month',
  category?: ExpenseCategory,
  enabled = true
) {
  const params: Record<string, string> = { range };
  if (category) params.category = category;
  return useAppQuery<ExpenseListResponse>({
    queryKey: posQueryKeys.expenses.list(params),
    endpoint: '/expenses',
    apiOptions: { params },
    policy: 'realtime',
    queryOptions: { enabled },
  });
}

export function useCreateExpense() {
  return useAppMutation<ShopExpenseItem, ExpenseCreatePayload>({
    endpoint: '/expenses',
    method: 'POST',
    invalidateKeys: [posQueryKeys.expenses.all, posQueryKeys.galla.today, ['pos', 'reports']],
    showSuccessToast: true,
    showErrorToast: true,
    successMessage: 'Expense added',
  });
}

export function useGallaToday(enabled = true) {
  return useAppQuery<GallaStatusResponse>({
    queryKey: posQueryKeys.galla.today,
    endpoint: '/galla/today',
    policy: 'realtime',
    queryOptions: { enabled },
  });
}

export function useOpenGalla() {
  return useAppMutation<GallaStatusResponse, GallaOpenPayload>({
    endpoint: '/galla/open',
    method: 'POST',
    invalidateKeys: [posQueryKeys.galla.today, posQueryKeys.galla.history],
    showSuccessToast: true,
    showErrorToast: true,
    successMessage: 'Opening cash saved',
  });
}

export function useCloseGalla() {
  return useAppMutation<GallaStatusResponse, GallaClosePayload>({
    endpoint: '/galla/close',
    method: 'POST',
    invalidateKeys: [posQueryKeys.galla.today, posQueryKeys.galla.history],
    showSuccessToast: true,
    showErrorToast: true,
    successMessage: 'Galla matched & closed',
  });
}
