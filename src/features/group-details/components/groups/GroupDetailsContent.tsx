import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { RefreshControl, ScrollView, View } from 'react-native';
import { useRouter } from 'expo-router';
import type { FlashListRef } from '@shopify/flash-list';

import { Button } from '@/components/ui/atoms/Button';
import { Text } from '@/components/ui/atoms/Text';
import { FilterChipBar } from '@/components/ui/molecules/FilterChipBar';
import { FEED_SCROLL_POSITION } from '@/components/ui/organisms/AppFlashList';
import { AppModal } from '@/components/primitives/modal/AppModal';
import { useSafeAreaPadding } from '@/core/hooks/useSafeAreaPadding';
import { useTheme } from '@/core/hooks/useTheme';
import { routes } from '@/core/navigation/routes';
import { CreateDebtReminderSheet } from '@/features/debt-reminders/components/CreateDebtReminderSheet';

import { useGroupTabFeed } from '../../hooks/useGroupTabFeed';
import { GroupDetailResponse } from '../../types';
import type { FeedTransactionFilter } from '../../utils/feedFilterOptions';
import {
  SHARED_FEED_FILTER_OPTIONS,
  SOLO_FEED_FILTER_OPTIONS,
} from '../../utils/feedFilterOptions';
import { buildDockSummaryDisplay, buildOverviewSheetDisplay } from '../../utils/feedOverviewHelper';
import {
  DetailsListElement,
  SafeFlashList,
  detailsListItemType,
  detailsListKeyExtractor,
  useFeedScrollPrefetch,
} from '../common/DetailsFlashList';
import { GroupBottomDock, type BottomDockAction } from '../common/GroupBottomDock';
import { GroupDetailsTabs } from '../common/GroupDetailsTabs';
import { GroupOverviewSheet } from '../common/GroupOverviewSheet';
import {
  FeedPaginationHeader,
  TransactionEmptyState,
  TransactionErrorState,
  TransactionHeaderState,
  TransactionLoadingState,
} from '../common/TransactionListStates';
import { GroupActivityTab } from './GroupActivityTab';
import { GroupMembersTab } from './GroupMembersTab';
import { GroupFeedRow } from './TransactionListItem';
import {
  TransactionRowActionsModal,
  useTransactionRowActions,
} from '../common/TransactionRowActionsModal';
import { GroupLedgerTab } from './ledger/GroupLedgerTab';
import ExportGroupModal from '../common/ExportGroupModal';

interface GroupDetailsContentProps {
  groupId: string;
  groupDetails?: GroupDetailResponse;
  myId: string;
  refetchGroup: () => void;
  overviewTriggerSeq?: number;
  initialTab?: string;
}

export const GroupDetailsContent = ({
  groupId,
  groupDetails,
  myId,
  refetchGroup,
  overviewTriggerSeq = 0,
  initialTab,
}: GroupDetailsContentProps) => {
  const router = useRouter();
  const { colors, isDark } = useTheme();
  const { normalScrollStyle } = useSafeAreaPadding();
  const [showExportModal, setShowExportModal] = useState(false);
  const [showOverviewModal, setShowOverviewModal] = useState(false);
  const {
    selectedActionTx,
    handleOpenTransaction,
    handleEditTransaction,
    handleLongPressTransaction,
    handleCloseActionModal,
  } = useTransactionRowActions();

  const {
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
    feedErrorMessage,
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
    handleDeleteTransaction,
  } = useGroupTabFeed({ groupId, groupDetails, myId, refetchGroup, initialTab });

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

  useEffect(() => {
    if (overviewTriggerSeq > 0) {
      setShowOverviewModal(true);
    }
  }, [overviewTriggerSeq]);

  const handleOpenOverview = useCallback(() => {
    setShowOverviewModal(true);
  }, []);

  const handleCloseOverview = useCallback(() => {
    setShowOverviewModal(false);
  }, []);

  const handleSelectOverviewFilter = useCallback(
    (filter: FeedTransactionFilter) => {
      setActiveTab('Feed');
      setTxTypeFilter(filter);
    },
    [setActiveTab, setTxTypeFilter]
  );

  const handleAddByType = useCallback(
    (transactionType: 'EXPENSE' | 'INCOME' | 'INVESTMENT') => {
      router.push(
        routes.transaction.add({
          groupId,
          groupType: groupDetails?.group_type || 'SHARED',
          transactionType,
        })
      );
    },
    [router, groupId, groupDetails?.group_type]
  );

  const dockSummary = useMemo(
    () =>
      buildDockSummaryDisplay({
        groupDetails,
        summary,
        balances: effectiveBalances,
        myShareAmount,
        isSingleMemberGroup,
        isFriendGroup: false,
      }),
    [groupDetails, summary, effectiveBalances, myShareAmount, isSingleMemberGroup]
  );

  const overviewModel = useMemo(
    () =>
      buildOverviewSheetDisplay({
        groupDetails,
        summary,
        balances: effectiveBalances,
        myShareAmount,
        isSingleMemberGroup,
        isFriendGroup: false,
      }),
    [groupDetails, summary, effectiveBalances, myShareAmount, isSingleMemberGroup]
  );

  const dockActions = useMemo<BottomDockAction[]>(
    () => [
      {
        key: 'expense',
        label: 'Expense',
        icon: 'add',
        tone: 'expense',
        accessibilityLabel: 'Add Expense',
        onPress: () => handleAddByType('EXPENSE'),
      },
      {
        key: 'income',
        label: 'Income',
        icon: 'add',
        tone: 'income',
        accessibilityLabel: 'Add Income',
        onPress: () => handleAddByType('INCOME'),
      },
      {
        key: 'invest',
        label: 'Invest',
        icon: 'add',
        tone: 'investment',
        accessibilityLabel: 'Add Investment',
        onPress: () => handleAddByType('INVESTMENT'),
      },
    ],
    [handleAddByType]
  );

  const handleInsightsFromHeader = useCallback(() => {
    router.push(
      routes.group.report(groupId, {
        groupName: groupDetails?.display_title || groupDetails?.name,
      })
    );
  }, [router, groupId, groupDetails?.display_title, groupDetails?.name]);

  const renderItem = useCallback(
    ({ item }: { item: DetailsListElement }) => {
      if (item.type === 'transaction_header') {
        return (
          <TransactionHeaderState title={item.title} onActionPress={handleInsightsFromHeader} />
        );
      }
      if (item.type === 'transaction_item') {
        return (
          <GroupFeedRow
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
    [myId, isDark, handleOpenTransaction, handleLongPressTransaction, handleInsightsFromHeader]
  );

  return (
    <>
      <View className="bg-card flex-1">
        <View className="bg-card">
          <GroupDetailsTabs tabs={displayTabs} activeTab={activeTab} onTabPress={setActiveTab} />
          {activeTab === 'Feed' && (
            <FilterChipBar
              options={isSingleMemberGroup ? SOLO_FEED_FILTER_OPTIONS : SHARED_FEED_FILTER_OPTIONS}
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
                    <TransactionErrorState message={feedErrorMessage} onRetry={handleRetryFeed} />
                  ) : (
                    <TransactionEmptyState
                      description="Add or import transactions to get started."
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
                <GroupLedgerTab
                  groupId={groupId}
                  currency={groupDetails?.currency || 'INR'}
                  enabled={activeTab === 'Ledger'}
                />
              )}
              {activeTab === 'Members' && (
                <GroupMembersTab
                  members={groupDetails?.members || []}
                  onAddMembersPress={onAddMembersPress}
                  isAdmin={isAdmin}
                  myId={myId}
                  balances={effectiveBalances}
                  onRemoveMemberPress={handleRemoveMemberPress}
                  onLeaveGroupPress={handleLeaveGroupPress}
                />
              )}
              {activeTab === 'Manage' && (
                <GroupActivityTab
                  groupId={groupId}
                  groupName={groupDetails?.name}
                  isSingleMember={isSingleMemberGroup}
                  onOpenReminders={() =>
                    router.push(
                      routes.group.reminders(groupId, {
                        groupName: groupDetails?.name || '',
                      })
                    )
                  }
                  onOpenImport={() =>
                    router.push(
                      routes.group.import(groupId, {
                        groupName: groupDetails?.name || '',
                        displayTitle: groupDetails?.display_title || groupDetails?.name || '',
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
            onSummaryPress={handleOpenOverview}
            actions={dockActions}
          />
        )}
      </View>

      <GroupOverviewSheet
        visible={showOverviewModal}
        onClose={handleCloseOverview}
        title={overviewModel.title}
        primaryLabel={overviewModel.primaryLabel}
        primaryAmount={overviewModel.primaryAmount}
        secondaryLabel={overviewModel.secondaryLabel}
        secondaryAmount={overviewModel.secondaryAmount}
        secondaryTone={overviewModel.secondaryTone}
        metrics={overviewModel.metrics}
        onSelectFilter={handleSelectOverviewFilter}
        onTitlePress={handleInsightsFromHeader}
      />

      <CreateDebtReminderSheet
        sheetRef={createReminderSheetRef}
        groupId={groupId}
        members={memberOptions}
        onSuccess={refetchGroup}
      />

      <ExportGroupModal
        visible={showExportModal}
        onClose={() => setShowExportModal(false)}
        groupId={groupId}
        groupName={groupDetails?.name}
      />

      <TransactionRowActionsModal
        transaction={selectedActionTx}
        onClose={handleCloseActionModal}
        onEdit={handleEditTransaction}
        onDelete={handleDeleteTransaction}
      />

      <AppModal
        visible={showLimitModal}
        onClose={() => setShowLimitModal(false)}
        title="Limit Reached">
        <View className="w-full items-center pt-2">
          <Text size="p1" variant="muted" className="mb-6 text-center">
            This group has already reached the maximum limit of 20 members.
          </Text>
          <Button
            label="OK"
            onPress={() => setShowLimitModal(false)}
            className="h-12 w-full rounded-xl"
          />
        </View>
      </AppModal>
    </>
  );
};
