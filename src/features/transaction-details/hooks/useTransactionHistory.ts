import { useAppQuery } from '@/core/hooks/useAppQuery';
import { transactionHistoryQueryKeys } from '@/core/constants/queryKeys';

export { transactionHistoryQueryKeys };

export interface SplitDetailHistory {
  user_id: string;
  percentage: number | null;
  owed_amount: number;
  split_method: string;
}

export interface PaidByHistory {
  amount: number;
  user_id: string;
}

export interface TransactionChanges {
  title?: string;
  amount?: number;
  date?: string;
  category?: string;
  description?: string;
  payment_method?: string;
  transaction_type?: string;
  paid_by?: PaidByHistory[];
  split_details?: SplitDetailHistory[];
}

export interface TransactionHistoryRecord {
  id: string;
  transaction_id: string;
  group_id: string;
  changed_by: string;
  action: 'UPDATE' | 'CREATE' | 'DELETE';
  update_source: 'MANUAL' | 'AI';
  changes: TransactionChanges;
  ai_command_text: string | null;
  timestamp: string;
}

export interface TransactionHistoryResponse {
  success: boolean;
  statusCode: number;
  message: string;
  data: TransactionHistoryRecord[];
  meta: any;
}

export const useTransactionHistory = (transactionId: string) => {
  return useAppQuery<TransactionHistoryRecord[]>({
    queryKey: transactionHistoryQueryKeys.byTransaction(transactionId),
    endpoint: `/transaction-history/transaction/${transactionId}`,
    policy: 'detail',
    queryOptions: { enabled: !!transactionId },
  });
};
