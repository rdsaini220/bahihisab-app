import { useCallback, useRef } from 'react';
import { useAppQuery, useAppMutation } from '@/core/hooks/useAppQuery';
import { transactionDetailsQueryKeys } from '@/core/constants/queryKeys';
import { TransactionDetail, TransactionItem } from '@/types/transactions';
import { useAppDialogStore } from '@/core/alert-dialog/useAppDialogStore';
import { useInvalidateOnTransaction } from '@/features/add-transaction/hooks/useInvalidateOnTransaction';
import { useAuthStore } from '@/core/store/auth.store';

export { transactionDetailsQueryKeys };

export const useTransactionDetailsQuery = (transactionId: string) => {
  return useAppQuery<TransactionDetail>({
    queryKey: transactionDetailsQueryKeys.detail(transactionId),
    endpoint: `/transactions/${transactionId}`,
    policy: 'detail',
    queryOptions: { enabled: !!transactionId },
  });
};

export const useDeleteTransactionMutation = (transactionId: string) => {
  return useAppMutation<void, void>({
    endpoint: `/transactions/${transactionId}`,
    method: 'DELETE',
    showSuccessToast: true,
    showErrorToast: true,
  });
};

interface UseDeleteTransactionWithConfirmOptions {
  transaction: TransactionDetail | TransactionItem;
  friendId?: string | null;
  onSuccess?: () => void;
}

/** One mutation observer per screen, rather than per recycled transaction row. */
export const useTransactionDeleteAction = () => {
  const showDialog = useAppDialogStore((state) => state.show);
  const { mutateAsync, isPending } = useAppMutation<void, { id: string }>({
    endpoint: ({ id }) => `/transactions/${id}`,
    method: 'DELETE',
    showSuccessToast: true,
    showErrorToast: true,
  });
  const { onTransactionSaved } = useInvalidateOnTransaction();
  const myId = useAuthStore((state) => state.user?.id) || '';
  const deleting = useRef(false);

  const promptDelete = useCallback(
    ({ transaction, friendId, onSuccess }: UseDeleteTransactionWithConfirmOptions) => {
      if (deleting.current) return;
      // Capture the selected transaction before the cell is recycled for another item.
      showDialog({
        type: 'confirm',
        title: 'Delete Transaction',
        description:
          'Are you sure you want to delete this transaction? This action cannot be undone.',
        confirmLabel: 'Delete',
        cancelLabel: 'Cancel',
        destructive: true,
        onConfirm: async () => {
          if (deleting.current) return;
          deleting.current = true;
          try {
            await mutateAsync({ id: transaction.id });
            const resolvedFriendId =
              friendId ||
              (transaction.group_type === 'FRIEND'
                ? transaction.split_details.find((s) => s.user_id !== myId)?.user_id ||
                  transaction.paid_by.find((p) => p.user_id !== myId)?.user_id ||
                  null
                : null);

            onTransactionSaved({
              transaction: {
                ...transaction,
                split_details: transaction.split_details.map((split) => ({
                  ...split,
                  percentage: split.percentage ?? 0,
                })),
              },
              groupId: transaction.group_id || null,
              groupType: transaction.group_type || null,
              friendId: resolvedFriendId,
              action: 'delete',
            });
            onSuccess?.();
          } catch {
            // useAppMutation displays the error; failed requests leave the cache untouched.
          } finally {
            deleting.current = false;
          }
        },
      });
    },
    [showDialog, mutateAsync, onTransactionSaved, myId]
  );

  return { promptDelete, isDeleting: isPending };
};

export const useDeleteTransactionWithConfirm = (
  options: UseDeleteTransactionWithConfirmOptions
) => {
  const { promptDelete: promptTransactionDelete, isDeleting } = useTransactionDeleteAction();
  const { transaction, friendId, onSuccess } = options;
  const promptDelete = useCallback(
    () => promptTransactionDelete({ transaction, friendId, onSuccess }),
    [promptTransactionDelete, transaction, friendId, onSuccess]
  );
  return { promptDelete, isDeleting };
};
