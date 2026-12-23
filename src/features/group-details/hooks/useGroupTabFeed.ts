import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useRouter } from 'expo-router';
import { BottomSheetModal } from '@gorhom/bottom-sheet';
import { useQueryClient } from '@tanstack/react-query';

import { useAppDialog } from '@/core/alert-dialog/useAppDialogStore';
import { toast } from '@/components/primitives/toast';
import { queryKeys } from '@/core/constants/queryKeys';
import { useAppMutation } from '@/core/hooks/useAppQuery';
import { routes } from '@/core/navigation/routes';
import { useSelectionStore } from '@/core/store/selection.store';
import { useTransactionDeleteAction } from '@/features/transaction-details/hooks/useTransactionDetails';
import { TransactionItem } from '@/types/transactions';

import { DetailsListElement } from '../components/common/DetailsFlashList';
import {
  trimInfiniteQueryToFirstPage,
  useGroupBalancesQuery,
  useGroupLedgerQuery,
  useGroupTransactionsQuery,
  groupDetailsQueryKeys,
} from './useGroupDetails';
import { GroupDetailResponse, GroupMember } from '../types';
import { buildSummaryTransactionsFeed } from '../utils/buildTabFeed';
import {
  deriveBalancesFromLedger,
  getGroupDetailsSummary,
  groupTransactionsByMonth,
} from '../utils/groupDetailsHelper';
import { FeedTransactionFilter } from '../utils/feedFilterOptions';

const BASE_GROUP_TABS = [
  { label: 'Feed', icon: 'receipt-outline' },
  { label: 'Ledger', icon: 'wallet-outline' },
  { label: 'Members', icon: 'people-outline' },
  { label: 'Manage', icon: 'grid-outline' },
];

interface UseGroupTabFeedParams {
  groupId: string;
  groupDetails?: GroupDetailResponse;
  myId: string;
  refetchGroup: () => void;
  initialTab?: string;
}

export function useGroupTabFeed({
  groupId,
  groupDetails,
  myId,
  refetchGroup,
  initialTab,
}: UseGroupTabFeedParams) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { clearTempSelectedContacts } = useSelectionStore();
  const { confirm, error } = useAppDialog();
  const { promptDelete } = useTransactionDeleteAction();

  const resolvedInitialTab =
    initialTab && BASE_GROUP_TABS.some((t) => t.label === initialTab) ? initialTab : 'Feed';
  const [activeTab, setActiveTab] = useState(resolvedInitialTab);
  const [txTypeFilter, setTxTypeFilter] = useState<FeedTransactionFilter>('ALL');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [showLimitModal, setShowLimitModal] = useState(false);
  const createReminderSheetRef = useRef<BottomSheetModal>(null);

  const handleDeleteTransaction = useCallback(
    (transaction: TransactionItem, friendId?: string) => promptDelete({ transaction, friendId }),
    [promptDelete]
  );

  // Defer balances & ledger queries until the user opens Ledger or Members (keeps Feed load fast)
  const shouldLoadBalances = activeTab === 'Members' || activeTab === 'Ledger';
  const {
    data: balanceData,
    isLoading: isBalancesLoading,
    isError: isBalancesError,
  } = useGroupBalancesQuery(groupId, shouldLoadBalances);
  const {
    data: ledgerData,
    isLoading: isLedgerLoading,
    isFetching: isLedgerFetching,
    isError: isLedgerError,
  } = useGroupLedgerQuery(groupId, shouldLoadBalances);

  const rawPositiveBalances = useMemo(
    () => balanceData?.balances?.filter((b) => b.amount > 0) || [],
    [balanceData?.balances]
  );

  const effectiveBalances = useMemo(() => {
    if (rawPositiveBalances.length > 0) return rawPositiveBalances;
    if (ledgerData?.ledgers) {
      return deriveBalancesFromLedger(ledgerData.ledgers, String(myId)).balances;
    }
    return rawPositiveBalances;
  }, [rawPositiveBalances, ledgerData?.ledgers, myId]);

  const isBalanceVerificationPending =
    isBalancesLoading ||
    (rawPositiveBalances.length === 0 && !ledgerData && (isLedgerLoading || isLedgerFetching));
  const isBalanceVerificationError =
    isBalancesError || (rawPositiveBalances.length === 0 && !ledgerData && isLedgerError);

  const memberOptions = useMemo(() => {
    return (groupDetails?.members || []).map((m) => {
      const b = effectiveBalances.find((bal) => String(bal.user_id) === String(m.user_id));
      let netBalance = 0;
      if (b) {
        netBalance = b.status === 'YOU_GET' ? b.amount : -b.amount;
      }
      return {
        user_id: String(m.user_id),
        name: m.name || 'Member',
        avatar_url: m.avatar?.url,
        net_balance: netBalance,
      };
    });
  }, [groupDetails?.members, effectiveBalances]);

  const { mutateAsync: removeMemberAsync } = useAppMutation<unknown, string>({
    endpoint: (memberId) => `/groups/${groupId}/members/${memberId}`,
    method: 'DELETE',
    showSuccessToast: true,
    showErrorToast: true,
    invalidateKeys: [
      groupDetailsQueryKeys.groupDetails(groupId),
      groupDetailsQueryKeys.groupBalances(groupId),
      queryKeys.dashboard,
      queryKeys.groups,
      queryKeys.myGroups,
    ],
    mutationOptions: {
      onSuccess: () => {
        refetchGroup();
      },
    },
  });

  const handleRemoveMemberPress = useCallback(
    (member: GroupMember) => {
      if (isBalanceVerificationPending) {
        toast.info('Verifying member balances, please wait a moment...');
        return;
      }
      if (isBalanceVerificationError) {
        error({
          title: 'Unable to Verify Balances',
          description: 'Please pull down to refresh balances before removing a member.',
          confirmLabel: 'OK',
        });
        return;
      }

      const memberBalance = effectiveBalances.find(
        (b) => String(b.user_id) === String(member.user_id)
      );
      if (memberBalance && memberBalance.amount > 0) {
        error({
          title: 'Cannot Remove Member',
          description: `${member.name || 'This member'} has an outstanding balance in this group. You must settle all balances before they can be removed.`,
          confirmLabel: 'Settle Up',
          onConfirm: () => {
            router.push(
              routes.group.settleUp(groupId, {
                groupName: groupDetails?.name,
                groupType: groupDetails?.group_type,
              })
            );
          },
        });
      } else {
        confirm({
          title: 'Remove Member',
          description: `Are you sure you want to remove ${member.name || 'this member'} from the group?`,
          confirmLabel: 'Remove',
          onConfirm: async () => {
            if (member.user_id) {
              await removeMemberAsync(member.user_id);
            }
          },
        });
      }
    },
    [
      confirm,
      effectiveBalances,
      error,
      groupDetails?.group_type,
      groupDetails?.name,
      groupId,
      isBalanceVerificationError,
      isBalanceVerificationPending,
      removeMemberAsync,
      router,
    ]
  );

  const currentUserMember = groupDetails?.members?.find((m) => m.user_id === myId);
  const isAdmin =
    currentUserMember?.role?.toUpperCase() === 'ADMIN' ||
    currentUserMember?.role?.toUpperCase() === 'OWNER';

  const handleLeaveGroupPress = useCallback(() => {
    if (isAdmin) {
      error({
        title: 'Cannot Leave Group',
        description:
          'Group admins cannot leave the group. You can delete the group from Group Settings if needed.',
        confirmLabel: 'OK',
      });
      return;
    }

    if (isBalanceVerificationPending) {
      toast.info('Verifying member balances, please wait a moment...');
      return;
    }
    if (isBalanceVerificationError) {
      error({
        title: 'Unable to Verify Balances',
        description: 'Please pull down to refresh balances before leaving this group.',
        confirmLabel: 'OK',
      });
      return;
    }

    const myBalance = effectiveBalances.find((b) => String(b.user_id) === String(myId));
    if (myBalance && myBalance.amount > 0) {
      error({
        title: 'Cannot Leave Group',
        description:
          'You have an unsettled balance in this group. You must settle all balances before leaving.',
        confirmLabel: 'Settle Up',
        onConfirm: () => {
          router.push(
            routes.group.settleUp(groupId, {
              groupName: groupDetails?.name,
              groupType: groupDetails?.group_type,
            })
          );
        },
      });
    } else {
      confirm({
        title: 'Leave Group',
        description:
          'Are you sure you want to leave this group? Your past transaction history and splits will be preserved.',
        confirmLabel: 'Leave',
        onConfirm: async () => {
          if (myId) {
            await removeMemberAsync(myId);
            router.replace(routes.tabs.groups);
          }
        },
      });
    }
  }, [
    confirm,
    effectiveBalances,
    error,
    groupDetails?.group_type,
    groupDetails?.name,
    groupId,
    isAdmin,
    isBalanceVerificationError,
    isBalanceVerificationPending,
    myId,
    removeMemberAsync,
    router,
  ]);

  useEffect(() => {
    clearTempSelectedContacts();
    return () => {
      clearTempSelectedContacts();
    };
  }, [clearTempSelectedContacts]);

  const onAddMembersPress = useCallback(() => {
    if (!isAdmin) return;
    const currentCount = groupDetails?.members?.length || 0;
    const maxLimit = 20;
    if (currentCount >= maxLimit) {
      setShowLimitModal(true);
      return;
    }
    const limit = maxLimit - currentCount;
    clearTempSelectedContacts();
    router.push(routes.modal.memberSelect({ mode: 'groupMembers', limit, groupId }));
  }, [clearTempSelectedContacts, groupDetails?.members?.length, groupId, isAdmin, router]);

  const handleRemindPress = useCallback(() => {
    router.push(
      routes.group.reminders(groupId, {
        groupName: groupDetails?.name || '',
      })
    );
  }, [groupDetails?.name, groupId, router]);

  const totalMembersCount = Math.max(
    groupDetails?.total_members ?? 0,
    groupDetails?.members?.length ?? 0
  );
  const isSingleMemberGroup = totalMembersCount <= 1;

  const displayTabs = useMemo(() => {
    if (!isSingleMemberGroup) return BASE_GROUP_TABS;
    return BASE_GROUP_TABS.filter((t) => t.label !== 'Ledger');
  }, [isSingleMemberGroup]);

  useEffect(() => {
    if (isSingleMemberGroup && activeTab === 'Ledger') {
      setActiveTab('Feed');
    }
  }, [isSingleMemberGroup, activeTab]);

  const summary = useMemo(
    () =>
      getGroupDetailsSummary(
        groupDetails?.group_type || 'SHARED',
        groupDetails?.overall_net_status || undefined,
        groupDetails?.my_net_balance || 0,
        groupDetails?.total_group_spend || 0,
        groupDetails?.total_group_income || 0,
        groupDetails?.net_group_spend || 0,
        groupDetails?.total_group_investment || 0
      ),
    [groupDetails]
  );

  const myShareAmount = isSingleMemberGroup ? undefined : (groupDetails?.my_share ?? 0);

  // Fetch feed transactions immediately in parallel with group details using server-side type filter.
  const {
    data: transactionsInfiniteData,
    isLoading: isTransactionsLoading,
    isFetching: isTransactionsFetching,
    isError: isTransactionsError,
    error: transactionsError,
    hasNextPage,
    fetchNextPage,
    isFetchingNextPage,
    refetch: refetchTransactions,
  } = useGroupTransactionsQuery(groupId, Boolean(groupId) && activeTab === 'Feed', txTypeFilter);

  const transactionsItems = useMemo(
    () => transactionsInfiniteData?.pages?.flatMap((page) => page.data || []) || [],
    [transactionsInfiniteData]
  );
  const loadedPageCount = transactionsInfiniteData?.pages?.length ?? 0;

  const canLoadOlder = Boolean(activeTab === 'Feed' && hasNextPage);
  const isBackgroundRefreshing = isRefreshing || (isTransactionsFetching && !isFetchingNextPage);

  const handleLoadMore = useCallback(() => {
    if (activeTab === 'Feed' && hasNextPage && !isFetchingNextPage) {
      void fetchNextPage({ cancelRefetch: false });
    }
  }, [activeTab, hasNextPage, isFetchingNextPage, fetchNextPage]);

  const handleManualLoadMore = handleLoadMore;

  const groupedTransactions = useMemo(
    () => groupTransactionsByMonth(transactionsItems),
    [transactionsItems]
  );

  const handleRefresh = useCallback(async () => {
    setIsRefreshing(true);
    try {
      // Trim cached feed pages to page 1 so pull-to-refresh fetches 1 page instead of N sequential pages.
      trimInfiniteQueryToFirstPage(queryClient, groupDetailsQueryKeys.groupTransactions(groupId));
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: groupDetailsQueryKeys.groupDetails(groupId) }),
        queryClient.invalidateQueries({ queryKey: groupDetailsQueryKeys.groupBalances(groupId) }),
        queryClient.invalidateQueries({ queryKey: groupDetailsQueryKeys.groupLedger(groupId) }),
        queryClient.invalidateQueries({
          queryKey: groupDetailsQueryKeys.groupTransactions(groupId),
        }),
      ]);
    } finally {
      setIsRefreshing(false);
    }
  }, [groupId, queryClient]);

  const isFeedLoading =
    isTransactionsLoading && !transactionsInfiniteData && transactionsItems.length === 0;
  const isFeedError = isTransactionsError && transactionsItems.length === 0;
  const handleRetryFeed = useCallback(() => {
    void refetchTransactions();
  }, [refetchTransactions]);

  const flatData = useMemo<DetailsListElement[]>(() => {
    if (transactionsItems.length === 0) return [];
    return buildSummaryTransactionsFeed({
      isLoading: isFeedLoading,
      transactions: transactionsItems,
      groupedTransactions,
      myId,
    });
  }, [isFeedLoading, transactionsItems, groupedTransactions, myId]);

  return {
    activeTab,
    setActiveTab,
    txTypeFilter,
    setTxTypeFilter,
    displayTabs,
    isSingleMemberGroup,
    isAdmin,
    effectiveBalances,
    memberOptions,
    summary,
    myShareAmount,
    loadedPageCount,
    canLoadOlder,
    isFeedLoading,
    isFeedError,
    feedErrorMessage: transactionsError?.message,
    handleRetryFeed,
    isBackgroundRefreshing,
    flatData,
    isRefreshing,
    isFetchingNextPage,
    showLimitModal,
    setShowLimitModal,
    createReminderSheetRef,
    handleRefresh,
    handleLoadMore,
    handleManualLoadMore,
    handleRemoveMemberPress,
    handleLeaveGroupPress,
    onAddMembersPress,
    handleRemindPress,
    handleDeleteTransaction,
  };
}
