import React, { memo, useCallback } from 'react';
import { useRouter } from 'expo-router';
import { routes } from '@/core/navigation/routes';
import { TransactionItem } from '../../types';
import {
  SwipeableRowBase,
  closeActiveSwipeableRow,
} from '@/components/primitives/swipeable/SwipeableRow';
import { TransactionRowPresentation } from '../../utils/transactionRowPresentation';
import { TransactionFeedCard } from '../common/TransactionFeedCard';

interface FriendFeedRowProps {
  item: TransactionItem;
  display: TransactionRowPresentation;
  myId: string;
  showDivider?: boolean;
  isDark?: boolean;
  onOpen: (item: TransactionItem) => void;
  onLongPress?: (item: TransactionItem) => void;
}

/**
 * Zero-router, zero-ThemeContext, non-swipeable row matching ActivityCard's fast-scroll
 * profile (eliminates per-row ReanimatedSwipeable overhead that causes blank screens).
 */
export const FriendFeedRow = memo(
  ({
    item,
    display,
    myId,
    showDivider = true,
    isDark = false,
    onOpen,
    onLongPress,
  }: FriendFeedRowProps) => {
    const handlePress = useCallback(() => onOpen(item), [item, onOpen]);
    const handleLongPress = useCallback(
      () => (onLongPress ? onLongPress(item) : undefined),
      [item, onLongPress]
    );

    return (
      <TransactionFeedCard
        item={item}
        display={display}
        myId={myId}
        isDark={isDark}
        showDivider={showDivider}
        subtitleOverride={display.isFriendType ? undefined : item.group_name}
        onPress={handlePress}
        onLongPress={onLongPress ? handleLongPress : undefined}
      />
    );
  }
);

FriendFeedRow.displayName = 'FriendFeedRow';

interface FriendTransactionListItemProps {
  item: TransactionItem;
  display: TransactionRowPresentation;
  myId: string;
  friendId: string;
  showDivider?: boolean;
  onPress?: (id: string) => void;
  isDark?: boolean;
  onDelete: (transaction: TransactionItem, friendId?: string) => void;
}

export const FriendTransactionListItem = memo(
  ({
    item,
    display,
    myId,
    friendId,
    showDivider = true,
    onPress,
    isDark = false,
    onDelete,
  }: FriendTransactionListItemProps) => {
    const router = useRouter();

    const handleDelete = useCallback(() => onDelete(item, friendId), [onDelete, item, friendId]);
    const handlePress = useCallback(() => {
      if (closeActiveSwipeableRow()) return;
      if (onPress) {
        onPress(item.id);
      } else {
        router.push(
          routes.transaction.detail(String(item.id), {
            groupId: item.group_id ? String(item.group_id) : '',
          })
        );
      }
    }, [item, onPress, router]);

    const handleEdit = useCallback(() => {
      router.push(routes.transaction.edit(item.id));
    }, [item.id, router]);

    return (
      <SwipeableRowBase
        itemKey={item.id}
        isDark={isDark}
        onEdit={handleEdit}
        onDelete={handleDelete}>
        <TransactionFeedCard
          item={item}
          display={display}
          myId={myId}
          isDark={isDark}
          showDivider={showDivider}
          subtitleOverride={display.isFriendType ? undefined : item.group_name}
          onPress={handlePress}
        />
      </SwipeableRowBase>
    );
  }
);

FriendTransactionListItem.displayName = 'FriendTransactionListItem';
