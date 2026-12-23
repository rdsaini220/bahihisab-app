import React, { useCallback, useMemo } from 'react';
import { View, ActivityIndicator, RefreshControl } from 'react-native';
import { EmptyState } from '@/components/feedback/EmptyState';
import { AppContainer } from '@/components/ui/templates/AppContainer';
import { GroupFeedRow } from '@/features/group-details/components/groups/TransactionListItem';
import { FriendFeedRow } from '@/features/group-details/components/friends/FriendTransactionListItem';
import {
  TransactionRowActionsModal,
  useTransactionRowActions,
} from '@/features/group-details/components/common/TransactionRowActionsModal';
import { TransactionHeaderState } from '@/features/group-details/components/common/TransactionListStates';
import { TransactionItem } from '@/features/group-details/types';
import { formatMonthYear } from '@/features/group-details/utils/formatDate';
import { FlashListProps } from '@shopify/flash-list';
import { useTheme } from '@/core/hooks/useTheme';
import { useSafeAreaPadding } from '@/core/hooks/useSafeAreaPadding';

import { useTransactionDeleteAction } from '@/features/transaction-details/hooks/useTransactionDetails';

import { AppFlashList } from '@/components/ui/organisms/AppFlashList';
import {
  getTransactionRowPresentation,
  TransactionRowPresentation,
} from '@/features/group-details/utils/transactionRowPresentation';

type ListElement =
  | { type: 'header'; title: string }
  | {
      type: 'item';
      data: TransactionItem;
      display: TransactionRowPresentation;
      friendId?: string;
      showDivider: boolean;
    };

type SafeFlashListProps<T> = FlashListProps<T>;

const SafeFlashList = AppFlashList as unknown as React.ComponentType<
  SafeFlashListProps<ListElement>
>;

const keyExtractor = (item: ListElement) =>
  item.type === 'header' ? `header-${item.title}` : `item-${item.data.id}`;
const getItemType = (item: ListElement) =>
  item.type === 'header'
    ? 'header'
    : item.data.group_type === 'FRIEND'
      ? 'friend_item'
      : 'group_item';

const SectionHeader = React.memo(({ title }: { title: string }) => (
  <TransactionHeaderState title={title} />
));

interface AllTransactionsListProps {
  transactionsItems: TransactionItem[];
  isTransactionsLoading: boolean;
  myId: string;
  isRefetching?: boolean;
  isFetchingNextPage?: boolean;
  onRefresh?: () => void;
  onLoadMore?: () => void;
  onTransactionPress?: (item: TransactionItem) => void;
  scrollEnabled?: boolean;
}

export const AllTransactionsList: React.FC<AllTransactionsListProps> = ({
  transactionsItems,
  isTransactionsLoading,
  myId,
  isRefetching = false,
  isFetchingNextPage = false,
  onRefresh,
  onLoadMore,
  onTransactionPress,
  scrollEnabled = true,
}) => {
  const { colors, isDark } = useTheme();
  const { normalScrollStyle } = useSafeAreaPadding();
  const { promptDelete } = useTransactionDeleteAction();
  const {
    selectedActionTx,
    handleOpenTransaction,
    handleEditTransaction,
    handleLongPressTransaction,
    handleCloseActionModal,
  } = useTransactionRowActions(onTransactionPress);
  const handleDeleteTransaction = useCallback(
    (transaction: TransactionItem, friendId?: string) => promptDelete({ transaction, friendId }),
    [promptDelete]
  );
  const handleDeleteAction = useCallback(
    (tx: TransactionItem) => {
      const friendId =
        tx.group_type === 'FRIEND'
          ? tx.split_details.find((split) => split.user_id !== myId)?.user_id ||
            tx.paid_by.find((payer) => payer.user_id !== myId)?.user_id ||
            undefined
          : undefined;
      handleDeleteTransaction(tx, friendId);
    },
    [handleDeleteTransaction, myId]
  );
  const handleLoadMore = useCallback(() => {
    if (!isFetchingNextPage && !isRefetching) onLoadMore?.();
  }, [isFetchingNextPage, isRefetching, onLoadMore]);

  const flatData = useMemo(() => {
    const groups = transactionsItems.reduce((acc, item) => {
      const dateLabel = formatMonthYear(item.date);
      if (!acc.has(dateLabel)) acc.set(dateLabel, []);
      acc.get(dateLabel)!.push(item);
      return acc;
    }, new Map<string, TransactionItem[]>());

    const result: ListElement[] = [];
    Array.from(groups.entries()).forEach(([title, items]) => {
      if (items.length > 0) {
        result.push({ type: 'header', title });
        items.forEach((item, index) => {
          const friendId =
            item.group_type === 'FRIEND'
              ? item.split_details.find((split) => split.user_id !== myId)?.user_id ||
                item.paid_by.find((payer) => payer.user_id !== myId)?.user_id ||
                ''
              : undefined;
          result.push({
            type: 'item',
            data: item,
            friendId,
            showDivider: index < items.length - 1,
            display: getTransactionRowPresentation(item, myId, friendId),
          });
        });
      }
    });
    return result;
  }, [transactionsItems, myId]);

  const renderItem = useCallback(
    ({ item }: { item: ListElement }) => {
      if (item.type === 'header') {
        return <SectionHeader title={item.title} />;
      }

      const tx = item.data;
      if (tx.group_type === 'FRIEND') {
        return (
          <FriendFeedRow
            item={tx}
            myId={myId}
            display={item.display}
            showDivider={item.showDivider}
            onOpen={handleOpenTransaction}
            onLongPress={handleLongPressTransaction}
            isDark={isDark}
          />
        );
      }

      return (
        <GroupFeedRow
          display={item.display}
          showDivider={item.showDivider}
          onOpen={handleOpenTransaction}
          onLongPress={handleLongPressTransaction}
          item={tx}
          myId={myId}
          isDark={isDark}
        />
      );
    },
    [myId, isDark, handleOpenTransaction, handleLongPressTransaction]
  );

  if (isTransactionsLoading && transactionsItems.length === 0) {
    return null; // Handle loading state in parent with skeletons
  }

  return (
    <View className="bg-card" style={scrollEnabled ? { flex: 1 } : { minHeight: 200 }}>
      <SafeFlashList
        data={flatData}
        extraData={isDark}
        keyExtractor={keyExtractor}
        getItemType={getItemType}
        showsVerticalScrollIndicator={false}
        scrollEnabled={scrollEnabled}
        contentContainerStyle={scrollEnabled ? normalScrollStyle : undefined}
        refreshControl={
          scrollEnabled && onRefresh ? (
            <RefreshControl
              refreshing={isRefetching}
              onRefresh={onRefresh}
              tintColor={colors.primary}
            />
          ) : undefined
        }
        onEndReached={handleLoadMore}
        onEndReachedThreshold={0.5}
        renderItem={renderItem}
        ListFooterComponent={
          isFetchingNextPage ? (
            <View className="items-center justify-center py-6">
              <ActivityIndicator size="small" color={colors.primary} />
            </View>
          ) : null
        }
        ListEmptyComponent={
          <AppContainer className="py-10">
            <EmptyState
              title="No Transactions Found"
              description="Add or import transactions to get started."
              icon="wallet-outline"
            />
          </AppContainer>
        }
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
