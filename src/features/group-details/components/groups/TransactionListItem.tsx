import React, { memo, useCallback } from 'react';
import { useRouter } from 'expo-router';
import { TransactionItem } from '../../types';
import { routes } from '@/core/navigation/routes';
import {
  SwipeableRowBase,
  closeActiveSwipeableRow,
} from '@/components/primitives/swipeable/SwipeableRow';
import { TransactionRowPresentation } from '../../utils/transactionRowPresentation';
import { TransactionFeedCard } from '../common/TransactionFeedCard';

interface GroupFeedRowProps {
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
export const GroupFeedRow = memo(
  ({
    item,
    display,
    myId,
    showDivider = true,
    isDark = false,
    onOpen,
    onLongPress,
  }: GroupFeedRowProps) => {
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
        onPress={handlePress}
        onLongPress={onLongPress ? handleLongPress : undefined}
      />
    );
  }
);

GroupFeedRow.displayName = 'GroupFeedRow';

interface TransactionListItemProps {
  item: TransactionItem;
  display: TransactionRowPresentation;
  myId: string;
  showDivider?: boolean;
  onPress?: (id: string) => void;
  isDark?: boolean;
  onDelete: (transaction: TransactionItem, friendId?: string) => void;
}

export const TransactionListItem = memo(
  ({
    item,
    display,
    myId,
    showDivider = true,
    onPress,
    isDark = false,
    onDelete,
  }: TransactionListItemProps) => {
    const router = useRouter();

    const handleDelete = useCallback(() => onDelete(item), [onDelete, item]);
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
          onPress={handlePress}
        />
      </SwipeableRowBase>
    );
  }
);

TransactionListItem.displayName = 'TransactionListItem';
