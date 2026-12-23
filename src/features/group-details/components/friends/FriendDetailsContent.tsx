import React, { useState, useCallback, useEffect, useMemo, useRef } from 'react';
import { RefreshControl, ScrollView, View } from 'react-native';
import { useRouter } from 'expo-router';
import { BottomSheetModal } from '@gorhom/bottom-sheet';
import type { FlashListRef } from '@shopify/flash-list';
import { FilterChipBar } from '@/components/ui/molecules/FilterChipBar';
import { FEED_SCROLL_POSITION } from '@/components/ui/organisms/AppFlashList';
import { GroupBottomDock, type BottomDockAction } from '../common/GroupBottomDock';
import { GroupDetailsTabs } from '../common/GroupDetailsTabs';
import { FriendLedgers } from './FriendLedgers';
import ExportGroupModal from '../common/ExportGroupModal';
import { GroupDetailResponse } from '../../types';
import { groupTransactionsByMonth } from '../../utils/groupDetailsHelper';
import { FeedTransactionFilter, SHARED_FEED_FILTER_OPTIONS } from '../../utils/feedFilterOptions';
import { buildDockSummaryDisplay } from '../../utils/feedOverviewHelper';
import { GroupActivityTab } from '../groups/GroupActivityTab';
import { useQueryClient } from '@tanstack/react-query';
import { useTheme } from '@/core/hooks/useTheme';
import { CreateDebtReminderSheet } from '@/features/debt-reminders/components/CreateDebtReminderSheet';
import {
  FeedPaginationHeader,
  TransactionLoadingState,
  TransactionEmptyState,
  TransactionErrorState,
  TransactionHeaderState,
} from '../common/TransactionListStates';
import {
  SafeFlashList,
  DetailsListElement,
  detailsListKeyExtractor,
  detailsListItemType,
  useFeedScrollPrefetch,
} from '../common/DetailsFlashList';
import { useSafeAreaPadding } from '@/core/hooks/useSafeAreaPadding';
import {
  trimInfiniteQueryToFirstPage,
  useFriendTransactionsQuery,
  groupDetailsQueryKeys,
} from '../../hooks/useGroupDetails';
import { FriendFeedRow } from './FriendTransactionListItem';
import {
  TransactionRowActionsModal,
  useTransactionRowActions,
} from '../common/TransactionRowActionsModal';
import { routes } from '@/core/navigation/routes';

import { useTransactionDeleteAction } from '@/features/transaction-details/hooks/useTransactionDetails';
import { TransactionItem } from '@/types/transactions';

import { buildSummaryTransactionsFeed } from '../../utils/buildTabFeed';

type ListElement = DetailsListElement;

interface FriendDetailsContentProps {
  groupId: string;
  friendId: string;
  groupDetails?: GroupDetailResponse;
  myId: string;
  refetchGroup: () => void;
  overviewTriggerSeq?: number;
  initialTab?: string;
}

const TABS = [
  { label: 'Feed', icon: 'receipt-outline' },
  { label: 'Ledger', icon: 'wallet-outline' },
  { label: 'Manage', icon: 'grid-outline' },
];

export const FriendDetailsContent = ({
  groupId,
  friendId,
  groupDetails,
  myId,
  refetchGroup,
  overviewTriggerSeq = 0,
  initialTab,
}: FriendDetailsContentProps) => {
  const router = useRouter();
  const { colors, isDark } = useTheme();
  const { promptDelete } = useTransactionDeleteAction();
  const handleDeleteTransaction = useCallback(
    (transaction: TransactionItem, friendId?: string) => promptDelete({ transaction, friendId }),
    [promptDelete]
  );
  const queryClient = useQueryClient();
  const resolvedInitialTab =
    initialTab && TABS.some((t) => t.label === initialTab) ? initialTab : 'Feed';
  const [activeTab, setActiveTab] = useState(resolvedInitialTab);
  const [txTypeFilter, setTxTypeFilter] = useState<FeedTransactionFilter>('ALL');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [showExportModal, setShowExportModal] = useState(false);
  const {
    selectedActionTx,
    handleOpenTransaction,
    handleEditTransaction,
    handleLongPressTransaction,
    handleCloseActionModal,
  } = useTransactionRowActions();
  const { normalScrollStyle } = useSafeAreaPadding();

  const createReminderSheetRef = useRef<BottomSheetModal>(null);

  useEffect(() => {
    if (overviewTriggerSeq > 0) {
      setActiveTab('Ledger');
    }
  }, [overviewTriggerSeq]);

  const handleOpenBalances = useCallback(() => setActiveTab('Ledger'), []);

  const handleSendPress = useCallback(() => {
    router.push(
      routes.transaction.add({
        groupId,
        groupType: 'FRIEND',
        friendId,
        payerId: myId,
        transactionType: 'SETTLEMENT',
      })
    );
  }, [router, groupId, friendId, myId]);

  const handleReceivePress = useCallback(() => {
    router.push(
      routes.transaction.add({
        groupId,
        groupType: 'FRIEND',
        friendId,
        payerId: friendId,
        transactionType: 'SETTLEMENT',
      })
    );
  }, [router, groupId, friendId]);

  const handleAddFriendExpensePress = useCallback(() => {
    router.push(
      routes.transaction.add({
        groupId,
        groupType: 'FRIEND',
        friendId,
        transactionType: 'EXPENSE',
      })
    );
  }, [router, groupId, friendId]);

  const dockSummary = useMemo(
    () =>
      buildDockSummaryDisplay({
        groupDetails,
        isSingleMemberGroup: false,
        isFriendGroup: true,
      }),
    [groupDetails]
  );

  const dockActions = useMemo<BottomDockAction[]>(
    () => [
      {
        key: 'receive',
        label: 'Receive',
        icon: 'arrow-down-outline',
        tone: 'income',
        onPress: handleReceivePress,
      },
      {
        key: 'add',
        label: 'Add',
        icon: 'add',
        tone: 'primary',
        onPress: handleAddFriendExpensePress,
      },
      {
        key: 'pay',
        label: 'Pay',
        icon: 'arrow-up-outline',
        tone: 'expense',
        onPress: handleSendPress,
      },
    ],
    [handleReceivePress, handleAddFriendExpensePress, handleSendPress]
  );

  const memberOptions = useMemo(() => {
    const netBal = groupDetails?.overall_net_balance || 0;
    return (groupDetails?.members || []).map((m) => ({
      user_id: String(m.user_id),
      name: m.name || 'Member',
      avatar_url: m.avatar?.url,
      net_balance: String(m.user_id) !== String(myId) ? netBal : 0,
    }));
  }, [groupDetails?.members, groupDetails?.overall_net_balance, myId]);

  const friendName = useMemo(() => {
    const friend = groupDetails?.members?.find((m) => String(m.user_id) !== String(myId));
    return friend?.name || undefined;
  }, [groupDetails?.members, myId]);

  const friendReminderTitle = friendName ? `${friendName} Reminders` : undefined;

  // Fetch friend transactions immediately in parallel with group details using server-side type filter.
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
  } = useFriendTransactionsQuery(friendId, Boolean(friendId) && activeTab === 'Feed', txTypeFilter);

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

  // Pull-To-Refresh: Refetches core details & active friend transactions; marks ledgers/other filters stale
  const handleRefresh = useCallback(async () => {
    setIsRefreshing(true);
    try {
      trimInfiniteQueryToFirstPage(queryClient, groupDetailsQueryKeys.friendTransactions(friendId));
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: groupDetailsQueryKeys.groupDetails(groupId) }),
        queryClient.invalidateQueries({
          queryKey: groupDetailsQueryKeys.friendLedger(friendId, groupId),
        }),
        queryClient.invalidateQueries({
          queryKey: groupDetailsQueryKeys.friendTransactions(friendId),
        }),
      ]);
    } finally {
      setIsRefreshing(false);
    }
  }, [friendId, groupId, queryClient]);

  const isFeedLoading =
    isTransactionsLoading && !transactionsInfiniteData && transactionsItems.length === 0;
  const isFeedError = isTransactionsError && transactionsItems.length === 0;
  const handleRetryFeed = useCallback(() => void refetchTransactions(), [refetchTransactions]);

  // BUILD FLASHLIST DATA
  const flatData = useMemo(() => {
    if (transactionsItems.length === 0) return [];
    return buildSummaryTransactionsFeed({
      isLoading: isFeedLoading,
      transactions: transactionsItems,
      groupedTransactions,
      myId,
      friendId,
    });
  }, [isFeedLoading, transactionsItems, groupedTransactions, myId, friendId]);

  const feedListRef = useRef<FlashListRef<DetailsListElement>>(null);
  const prevFilterRef = useRef(txTypeFilter);
  const pendingFilterScrollRef = useRef(false);

  const { handleScrollBeginDrag, handleFeedScroll } = useFeedScrollPrefetch({
    scopeKey: `${groupId}:${txTypeFilter}`,
    loadedPageCount,
    hasNextPage: canLoadOlder,
    isFetchingNextPage,
    isBackgroundRefreshing,
    onLoadMore: handleLoadMore,
  });

  useEffect(() => {
    if (prevFilterRef.current !== txTypeFilter) {
      prevFilterRef.current = txTypeFilter;
      pendingFilterScrollRef.current = true;
    }
    if (pendingFilterScrollRef.current && !isFeedLoading) {
      pendingFilterScrollRef.current = false;
      const frame = requestAnimationFrame(() => {
        feedListRef.current?.scrollToOffset({ offset: 0, animated: false });
      });
      return () => cancelAnimationFrame(frame);
    }
    return undefined;
  }, [txTypeFilter, isFeedLoading]);

  const handleInsightsFromHeader = useCallback(() => {
    router.push(routes.group.report(groupId, { groupName: friendName || groupDetails?.name }));
  }, [router, groupId, friendName, groupDetails?.name]);

  const handleDeleteAction = useCallback(
    (tx: TransactionItem) => handleDeleteTransaction(tx, friendId),
    [handleDeleteTransaction, friendId]
  );

  const renderItem = useCallback(
    ({ item }: { item: ListElement }) => {
      if (item.type === 'transaction_header') {
        return (
          <TransactionHeaderState title={item.title} onActionPress={handleInsightsFromHeader} />
        );
      }
      if (item.type === 'transaction_item') {
        return (
          <FriendFeedRow
            item={item.data}
            display={item.display}
            myId={myId}
            isDark={isDark}
            showDivider={item.showDivider}
            onOpen={handleOpenTransaction}
            onLongPress={handleLongPressTransaction}
          />
        );
      }
      return null;
    },
    [isDark, handleOpenTransaction, handleLongPressTransaction, handleInsightsFromHeader, myId]
  );

  return (
    <View className="bg-card flex-1">
      <View className="bg-card">
        <GroupDetailsTabs tabs={TABS} activeTab={activeTab} onTabPress={setActiveTab} />
        {activeTab === 'Feed' && (
          <FilterChipBar
            options={SHARED_FEED_FILTER_OPTIONS}
            selectedValue={txTypeFilter}
            onSelect={setTxTypeFilter}
            className="bg-card border-border/55 border-b py-1"
          />
        )}
      </View>

      <View className="flex-1">
        <View className={activeTab === 'Feed' ? 'flex-1' : 'hidden'}>
          <View className="flex-1">
            <SafeFlashList
              ref={feedListRef}
              data={flatData}
              extraData={isDark}
              keyExtractor={detailsListKeyExtractor}
              getItemType={detailsListItemType}
              showsVerticalScrollIndicator={false}
              onScrollBeginDrag={handleScrollBeginDrag}
              onScroll={handleFeedScroll}
              scrollEventThrottle={48}
              maintainVisibleContentPosition={FEED_SCROLL_POSITION}
              refreshControl={
                <RefreshControl
                  refreshing={isRefreshing}
                  onRefresh={handleRefresh}
                  colors={[colors.primary]}
                  tintColor={isDark ? colors.white : colors.primary}
                />
              }
              renderItem={renderItem}
              ListEmptyComponent={
                isFeedLoading ? null : isFeedError ? (
                  <TransactionErrorState
                    message={transactionsError?.message}
                    onRetry={handleRetryFeed}
                  />
                ) : (
                  <TransactionEmptyState
                    description="Start adding expenses with this friend."
                    actionLabel={canLoadOlder ? 'Load Older Transactions' : undefined}
                    onAction={canLoadOlder ? handleManualLoadMore : undefined}
                  />
                )
              }
              ListFooterComponent={
                flatData.length > 0 ? (
                  <>
                    <FeedPaginationHeader
                      isFetching={isFetchingNextPage}
                      hasMore={canLoadOlder}
                      onLoadMore={handleManualLoadMore}
                    />
                    <View className="h-3" />
                  </>
                ) : (
                  <View className="h-3" />
                )
              }
            />
            {isFeedLoading && (
              <View pointerEvents="none" className="bg-card absolute inset-0 z-10">
                <TransactionLoadingState />
              </View>
            )}
          </View>
        </View>

        {activeTab !== 'Feed' && (
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={normalScrollStyle}
            refreshControl={
              <RefreshControl
                refreshing={isRefreshing}
                onRefresh={handleRefresh}
                tintColor={colors.primary}
              />
            }
            className="flex-1">
            {activeTab === 'Ledger' && (
              <FriendLedgers friend_user_id={friendId} groupId={groupId} enabled={!!groupDetails} />
            )}
            {activeTab === 'Manage' && (
              <GroupActivityTab
                groupId={groupId}
                groupName={groupDetails?.name}
                displayTitle={friendName || groupDetails?.name}
                onOpenReminders={() => {
                  router.push(
                    routes.group.reminders(groupId, {
                      groupName: groupDetails?.name || '',
                      displayTitle: friendReminderTitle || '',
                      friendName: friendName || '',
                      friendId: friendId || '',
                    })
                  );
                }}
                onOpenImport={() =>
                  router.push(
                    routes.group.import(groupId, {
                      groupName: groupDetails?.name || '',
                      displayTitle: friendName || groupDetails?.name || '',
                      friendId: friendId || '',
                    })
                  )
                }
                onOpenExport={() => setShowExportModal(true)}
              />
            )}
          </ScrollView>
        )}
      </View>

      {activeTab === 'Feed' && (
        <GroupBottomDock
          summaryTitle={dockSummary.summaryTitle}
          summarySubtitle={dockSummary.summarySubtitle}
          summaryAmount={dockSummary.summaryAmount}
          summaryStatusLabel={dockSummary.summaryStatusLabel}
          summaryTone={dockSummary.summaryTone}
          onSummaryPress={handleOpenBalances}
          actions={dockActions}
        />
      )}

      <CreateDebtReminderSheet
        sheetRef={createReminderSheetRef}
        groupId={groupId}
        defaultTargetUserId={friendId}
        defaultAmount={Math.abs(groupDetails?.my_net_balance || 0)}
        members={memberOptions}
        onSuccess={refetchGroup}
      />

      <ExportGroupModal
        visible={showExportModal}
        onClose={() => setShowExportModal(false)}
        groupId={groupId}
        groupName={friendName || groupDetails?.name}
      />

      <TransactionRowActionsModal
        transaction={selectedActionTx}
        onClose={handleCloseActionModal}
        onEdit={handleEditTransaction}
        onDelete={handleDeleteAction}
      />
    </View>
  );
};
