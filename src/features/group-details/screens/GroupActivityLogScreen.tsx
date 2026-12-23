import React, { useCallback, useMemo, useState } from 'react';
import { RefreshControl, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { FlashListProps } from '@shopify/flash-list';

import { ScreenContainer } from '@/components/ui/templates/ScreenContainer';
import { AppContainer } from '@/components/ui/templates/AppContainer';
import { Header } from '@/components/ui/organisms/Header';
import { AppFlashList } from '@/components/ui/organisms/AppFlashList';
import { FilterChipBar, FilterChipOption } from '@/components/ui/molecules/FilterChipBar';
import { EmptyState } from '@/components/feedback/EmptyState';
import { TransactionListItemSkeleton } from '@/features/group-details/components/common/TransactionListItemSkeleton';
import { toast } from '@/components/primitives/toast';
import { ActivityCard } from '@/features/activity/components/ActivityCard';
import { getNotificationGroup } from '@/features/activity/utils/activityHelper';
import { useFeedScrollPrefetch } from '@/features/group-details/components/common/DetailsFlashList';
import { SettingsSectionHeader } from '@/features/group-details/components/common/SettingsListRow';
import { FeedPaginationHeader } from '@/features/group-details/components/common/TransactionListStates';
import { NotificationItem, NotificationMetadata } from '@/types/notifications';

import { useAuthStore } from '@/core/store/auth.store';
import { useTheme } from '@/core/hooks/useTheme';
import { useSafeAreaPadding } from '@/core/hooks/useSafeAreaPadding';
import { routes } from '@/core/navigation/routes';
import { useGroupActivityLog } from '../hooks/useGroupActivityLog';
import { GroupActivityCategoryFilter, GroupActivityLogItem } from '../types';

type TimelineElement =
  | { type: 'header'; title: string; key: string }
  | { type: 'item'; data: NotificationItem; isLastInGroup: boolean; key: string };

type SafeFlashListProps<T> = FlashListProps<T>;
const SafeFlashList = AppFlashList as unknown as React.ComponentType<
  SafeFlashListProps<TimelineElement>
>;

const CATEGORY_OPTIONS: FilterChipOption<GroupActivityCategoryFilter>[] = [
  { label: 'All', value: 'ALL' },
  { label: 'Transactions', value: 'TRANSACTIONS' },
  { label: 'Members', value: 'MEMBERS' },
  { label: 'Settings', value: 'SETTINGS' },
  { label: 'Reminders', value: 'REMINDERS' },
];

const keyExtractor = (item: TimelineElement) => item.key;
const getItemType = (item: TimelineElement) => item.type;

function toNotificationItem(log: GroupActivityLogItem): NotificationItem {
  const rawMeta =
    log.metadata && Object.keys(log.metadata).length > 0 ? log.metadata : log.extra_data || {};
  const actorId = log.actor?.id || log.actor?.user_id;

  return {
    id: log.id,
    type: log.type || log.action,
    title: log.title || log.action.replace(/_/g, ' '),
    message: log.message || log.summary,
    metadata: rawMeta as NotificationMetadata,
    created_at: log.created_at,
    read_at: log.read_at ?? log.created_at,
    is_read: log.is_read ?? true,
    actor: log.actor && actorId ? { id: actorId, name: log.actor.name } : undefined,
    actor_name: log.actor?.name,
  };
}

export const GroupActivityLogScreen: React.FC = () => {
  const router = useRouter();
  const { colors, isDark } = useTheme();
  const { normalScrollStyle } = useSafeAreaPadding();
  const currentUserId = useAuthStore((state) => state.user?.id);
  const { groupId, groupName, displayTitle } = useLocalSearchParams<{
    groupId: string;
    groupName?: string;
    displayTitle?: string;
  }>();

  const [category, setCategory] = useState<GroupActivityCategoryFilter>('ALL');

  const {
    logs,
    loadedPageCount,
    isLoading,
    isRefetching,
    isError,
    refetch,
    hasNextPage,
    fetchNextPage,
    isFetchingNextPage,
    isFetchNextPageError,
  } = useGroupActivityLog({
    groupId: groupId || '',
    category,
    enabled: Boolean(groupId),
  });

  const handleRefresh = useCallback(() => {
    void refetch();
  }, [refetch]);

  const loadMore = useCallback(() => {
    if (hasNextPage && !isFetchingNextPage) {
      void fetchNextPage({ cancelRefetch: false });
    }
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  const { handleScrollBeginDrag, handleFeedScroll } = useFeedScrollPrefetch({
    scopeKey: `${groupId || ''}:${category}`,
    loadedPageCount,
    hasNextPage: Boolean(hasNextPage),
    isFetchingNextPage,
    isBackgroundRefreshing: isRefetching && !isFetchingNextPage,
    onLoadMore: loadMore,
  });

  const headerSubtitle = displayTitle || groupName || 'Group History';

  const logById = useMemo(() => {
    const map = new Map<string, GroupActivityLogItem>();
    for (const log of logs) {
      map.set(log.id, log);
    }
    return map;
  }, [logs]);

  const handleItemPress = useCallback(
    (notification: NotificationItem) => {
      const log = logById.get(notification.id);
      const action = log?.action || notification.type;

      if (
        action === 'TRANSACTION_DELETED' ||
        action === 'GROUP_DELETED' ||
        action === 'REMINDER_DELETED'
      ) {
        toast.info('This item was deleted and is no longer available.');
        return;
      }

      if (
        action === 'TRANSACTION_CREATED' ||
        action === 'TRANSACTION_UPDATED' ||
        action === 'SETTLEMENT_CREATED'
      ) {
        const meta = notification.metadata as Record<string, unknown> | undefined;
        const txId =
          log?.entity_id ||
          (typeof meta?.transaction_id === 'string' ? meta.transaction_id : undefined) ||
          (typeof meta?.entity_id === 'string' ? meta.entity_id : undefined);
        if (txId) {
          router.push(routes.transaction.detail(txId, { groupId }));
        }
        return;
      }

      if (action === 'REMINDER_CREATED' || action === 'REMINDER_PAID') {
        if (groupId) {
          router.push(routes.group.reminders(groupId, { groupName: headerSubtitle }));
        }
      }
    },
    [groupId, headerSubtitle, logById, router]
  );

  const timelineItems = useMemo<TimelineElement[]>(() => {
    const groups: Record<string, NotificationItem[]> = {
      Today: [],
      Yesterday: [],
      'This Week': [],
      Older: [],
    };

    for (const log of logs) {
      const mapped = toNotificationItem(log);
      const bucket = getNotificationGroup(mapped.created_at);
      groups[bucket].push(mapped);
    }

    const elements: TimelineElement[] = [];
    for (const [title, items] of Object.entries(groups)) {
      if (items.length === 0) continue;
      elements.push({ type: 'header', title, key: `header-${title}` });
      items.forEach((item, idx) => {
        elements.push({
          type: 'item',
          data: item,
          isLastInGroup: idx === items.length - 1,
          key: `log-${item.id}`,
        });
      });
    }
    return elements;
  }, [logs]);

  const renderItem = useCallback(
    ({ item }: { item: TimelineElement }) => {
      if (item.type === 'header') {
        return <SettingsSectionHeader title={item.title} />;
      }
      return (
        <ActivityCard
          notification={item.data}
          currentUserId={currentUserId}
          onPress={handleItemPress}
          isLast={item.isLastInGroup}
        />
      );
    },
    [currentUserId, handleItemPress]
  );

  return (
    <ScreenContainer>
      <Header title="Activity Log" subtitle={headerSubtitle} showBackButton className="border-0" />

      <View className="bg-card border-border/55 border-b py-1">
        <FilterChipBar options={CATEGORY_OPTIONS} selectedValue={category} onSelect={setCategory} />
      </View>

      <View className="bg-card flex-1">
        {isLoading && !isRefetching && logs.length === 0 ? (
          <View className="bg-card flex-1">
            {[1, 2, 3, 4, 5].map((idx) => (
              <TransactionListItemSkeleton key={idx} />
            ))}
          </View>
        ) : isError ? (
          <AppContainer className="py-6">
            <EmptyState
              type="error"
              title="Could Not Load Activity Log"
              description="Unable to load group event history right now."
              actionLabel="Try Again"
              onAction={handleRefresh}
              icon="alert-circle-outline"
            />
          </AppContainer>
        ) : timelineItems.length === 0 ? (
          <AppContainer className="py-6">
            <EmptyState
              title="No Activity Yet"
              description="Group edits, member updates, expenses, settlements, and reminders will appear here."
              icon="pulse-outline"
            />
          </AppContainer>
        ) : (
          <SafeFlashList
            data={timelineItems}
            extraData={isDark}
            renderItem={renderItem}
            keyExtractor={keyExtractor}
            getItemType={getItemType}
            contentContainerStyle={normalScrollStyle}
            showsVerticalScrollIndicator={false}
            onScrollBeginDrag={handleScrollBeginDrag}
            onScroll={handleFeedScroll}
            scrollEventThrottle={48}
            refreshControl={
              <RefreshControl
                refreshing={isRefetching}
                onRefresh={handleRefresh}
                colors={[colors.primary]}
                tintColor={isDark ? colors.white : colors.primary}
              />
            }
            ListFooterComponent={
              <FeedPaginationHeader
                isFetching={isFetchingNextPage}
                hasMore={Boolean(hasNextPage)}
                isError={isFetchNextPageError}
                onLoadMore={loadMore}
                label="Load more"
                icon="chevron-down-outline"
              />
            }
          />
        )}
      </View>
    </ScreenContainer>
  );
};
