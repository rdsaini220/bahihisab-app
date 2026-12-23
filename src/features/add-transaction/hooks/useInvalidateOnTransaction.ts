import { useCallback } from 'react';
import { useQueryClient, QueryClient } from '@tanstack/react-query';
import {
  groupDetailsQueryKeys,
  queryKeys,
  transactionDetailsQueryKeys,
  transactionHistoryQueryKeys,
} from '@/core/constants/queryKeys';
import { TransactionItem } from '@/types/transactions';
import { updateQueryCache } from '@/core/hooks/useAppQClient';
import { useAuthStore } from '@/core/store/auth.store';

export interface InvalidateOptions {
  /** The newly created/updated transaction returned from the API */
  transaction: TransactionItem;
  /** Group ID the transaction belongs to (null for personal / friend ledger transactions) */
  groupId: string | null;
  /** Group type (EXPENSE | INCOME | INVESTMENT | LOAN | FRIEND) */
  groupType?: string | null;
  /** Friend user-id when the context is a 1-on-1 friend (used for friend ledger key) */
  friendId?: string | null;
  /** Action type: 'add' | 'update' | 'delete' (defaults to 'add') */
  action?: 'add' | 'update' | 'delete';
}

/**
 * Pure function to perform transaction cache invalidations/updates.
 * Can be used inside React hooks or in background tasks (e.g. FCM handlers).
 *
 * Optimized for Large Scale:
 * Uses `refetchType: 'active'` so only active (visible) screens refetch immediately,
 * while inactive background query caches are marked stale and automatically refetched when focused.
 */
export const invalidateOnTransaction = (
  queryClient: QueryClient,
  { transaction, groupId, groupType, friendId, action = 'add' }: InvalidateOptions
) => {
  const resolvedGroupId = groupId || transaction.group_id;
  const resolvedGroupType = groupType || transaction.group_type;

  // ── 1. Update or Invalidate Transaction Detail & History Cache ──
  if (action === 'add') {
    if (transaction?.id) {
      queryClient.setQueryData(transactionDetailsQueryKeys.detail(transaction.id), transaction);
    }
  } else if (action === 'update') {
    if (transaction?.id) {
      queryClient.invalidateQueries({
        queryKey: transactionDetailsQueryKeys.detail(transaction.id),
        refetchType: 'all',
      });
      queryClient.invalidateQueries({
        queryKey: transactionHistoryQueryKeys.byTransaction(transaction.id),
        refetchType: 'all',
      });
    }
  } else if (action === 'delete') {
    // Deleted endpoints no longer exist; refetching them causes avoidable 404 errors.
    queryClient.removeQueries({
      queryKey: transactionDetailsQueryKeys.detail(transaction.id),
      exact: true,
    });
    queryClient.removeQueries({
      queryKey: transactionHistoryQueryKeys.byTransaction(transaction.id),
      exact: true,
    });
  }

  // ── 2. Group Details & Ledger — refetch so totals, ledgers & balances are up-to-date ──
  if (resolvedGroupId) {
    queryClient.invalidateQueries({
      queryKey: groupDetailsQueryKeys.groupDetails(resolvedGroupId),
      refetchType: 'active',
    });
    queryClient.invalidateQueries({
      queryKey: groupDetailsQueryKeys.groupBalances(resolvedGroupId),
      refetchType: 'active',
    });
    queryClient.invalidateQueries({
      queryKey: groupDetailsQueryKeys.groupLedger(resolvedGroupId),
      refetchType: 'active',
    });
    queryClient.invalidateQueries({
      queryKey: groupDetailsQueryKeys.groupActivityLog(resolvedGroupId),
      refetchType: 'active',
    });
  }

  // ── 3. Group Transactions list — optimistic add/update/delete ────────
  if (resolvedGroupId) {
    updateQueryCache<TransactionItem>(queryClient, {
      type: action,
      queryKey: groupDetailsQueryKeys.groupTransactions(resolvedGroupId),
      data: action === 'delete' ? transaction.id : transaction,
      isInfinite: true,
    });
    queryClient.invalidateQueries({
      queryKey: groupDetailsQueryKeys.groupTransactions(resolvedGroupId),
      refetchType: 'active',
    });
  }

  const myId = useAuthStore.getState().user?.id;
  const normalizedMyId = myId ? String(myId).toLowerCase() : null;
  const participantIds = new Set<string>();
  transaction.paid_by?.forEach((p) => p?.user_id && participantIds.add(String(p.user_id)));
  transaction.split_details?.forEach((s) => s?.user_id && participantIds.add(String(s.user_id)));
  const otherUserIds = normalizedMyId
    ? Array.from(participantIds).filter((id) => id.toLowerCase() !== normalizedMyId)
    : Array.from(participantIds);
  const affectsFriends =
    resolvedGroupType === 'FRIEND' ||
    transaction.transaction_type === 'SETTLEMENT' ||
    Boolean(friendId) ||
    (normalizedMyId ? otherUserIds.length > 0 : participantIds.size > 1);

  // Resolve friend ID for FRIEND-group or SETTLEMENT transactions (SETTLEMENT or EXPENSE)
  let resolvedFriendId = friendId;
  if (!resolvedFriendId && (resolvedGroupType === 'FRIEND' || transaction.transaction_type === 'SETTLEMENT')) {
    const fallbackId = transaction.paid_by?.[0]?.user_id || transaction.split_details?.[0]?.user_id;
    resolvedFriendId = otherUserIds[0] || (fallbackId ? String(fallbackId) : null);
  }

  // ── 3b. Friend Transactions list — optimistic add/update/delete ──────
  if (resolvedFriendId) {
    updateQueryCache<TransactionItem>(queryClient, {
      type: action,
      queryKey: groupDetailsQueryKeys.friendTransactions(resolvedFriendId),
      data: action === 'delete' ? transaction.id : transaction,
      isInfinite: true,
    });
    queryClient.invalidateQueries({
      queryKey: groupDetailsQueryKeys.friendTransactions(resolvedFriendId),
      refetchType: 'active',
    });
  }

  // ── 4. Groups lists (home/groups/selector caches) — invalidate spend & balance totals ──
  queryClient.invalidateQueries({
    queryKey: queryKeys.groups,
    refetchType: 'active',
  });
  queryClient.invalidateQueries({
    queryKey: queryKeys.myGroups,
    refetchType: 'active',
  });

  // ── 5 & 6. Friends lists & ledgers — only invalidate when transaction affects another member/friend ──
  if (affectsFriends) {
    queryClient.invalidateQueries({
      queryKey: queryKeys.friendsList,
      refetchType: 'active',
    });
    queryClient.invalidateQueries({
      queryKey: queryKeys.friendGroupsList,
      refetchType: 'active',
    });
    queryClient.invalidateQueries({
      queryKey: queryKeys.myFriends,
      refetchType: 'active',
    });

    if (otherUserIds.length > 0) {
      otherUserIds.forEach((otherId) => {
        queryClient.invalidateQueries({
          queryKey: ['friendLedger', otherId],
          refetchType: 'active',
        });
      });
    } else {
      queryClient.invalidateQueries({
        queryKey: ['friendLedger'],
        refetchType: 'active',
      });
    }

    if (resolvedFriendId && resolvedGroupId) {
      queryClient.invalidateQueries({
        queryKey: groupDetailsQueryKeys.friendLedger(resolvedFriendId, resolvedGroupId),
        refetchType: 'active',
      });
    }
  }

  // ── 7. Dashboard (home screen summaries) — invalidate ────────────
  queryClient.invalidateQueries({
    queryKey: queryKeys.dashboard,
    refetchType: 'active',
  });

  // ── 8. Notifications — invalidate ───────────────────────────────
  queryClient.invalidateQueries({
    queryKey: ['notifications'],
    refetchType: 'active',
  });

  // ── 9. Reports & Analytics — invalidate ──────────────────────────
  if (resolvedGroupId) {
    queryClient.invalidateQueries({
      queryKey: queryKeys.groupReport(resolvedGroupId),
      refetchType: 'active',
    });
    queryClient.invalidateQueries({
      queryKey: queryKeys.groupCategoryBreakdown(resolvedGroupId),
      refetchType: 'active',
    });
  }
  queryClient.invalidateQueries({
    queryKey: queryKeys.analytics,
    refetchType: 'active',
  });
  queryClient.invalidateQueries({
    queryKey: queryKeys.analyticsCategoryBreakdown,
    refetchType: 'active',
  });
  queryClient.invalidateQueries({
    queryKey: queryKeys.analyticsFriendsBreakdown,
    refetchType: 'active',
  });

  // ── 10. All Transactions — optimistic add/update/delete ────────
  updateQueryCache<TransactionItem>(queryClient, {
    type: action,
    queryKey: queryKeys.allTransactions(),
    data: action === 'delete' ? transaction.id : transaction,
    isInfinite: true,
  });
  queryClient.invalidateQueries({
    queryKey: ['allTransactions'],
    refetchType: 'active',
  });
  queryClient.invalidateQueries({
    queryKey: queryKeys.transactionsDomain.all,
    refetchType: 'active',
  });

  // ── 11. Debt Reminders — invalidate when settlements, friend flows, or minimal push payloads run ──
  if (
    transaction.transaction_type === 'SETTLEMENT' ||
    resolvedGroupType === 'FRIEND' ||
    !transaction.transaction_type
  ) {
    queryClient.invalidateQueries({
      queryKey: ['debt-reminders'],
      refetchType: 'active',
    });
  }
};

/**
 * Returns a callback that should be called in `onSuccess` of save/update mutations.
 */
export const useInvalidateOnTransaction = () => {
  const queryClient = useQueryClient();

  const onTransactionSaved = useCallback(
    (options: InvalidateOptions) => {
      invalidateOnTransaction(queryClient, options);
    },
    [queryClient]
  );

  return { onTransactionSaved };
};
