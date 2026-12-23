import React, { useCallback, useMemo, useState } from 'react';
import { RefreshControl, View } from 'react-native';
import { FlashListProps } from '@shopify/flash-list';
import { Href, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { EmptyState } from '@/components/feedback/EmptyState';
import { AppPressable } from '@/components/ui/atoms/AppPressable';
import { FilterChipBar, type FilterChipOption } from '@/components/ui/molecules/FilterChipBar';
import { AppFlashList } from '@/components/ui/organisms/AppFlashList';
import { Header } from '@/components/ui/organisms/Header';
import { AppContainer } from '@/components/ui/templates/AppContainer';
import { ScreenContainer } from '@/components/ui/templates/ScreenContainer';
import { useSafeAreaPadding } from '@/core/hooks/useSafeAreaPadding';
import { useTheme } from '@/core/hooks/useTheme';
import { useAuthStore } from '@/core/store/auth.store';
import { useFeedScrollPrefetch } from '@/features/group-details/components/common/DetailsFlashList';
import { SettingsSectionHeader } from '@/features/group-details/components/common/SettingsListRow';
import { FeedPaginationHeader } from '@/features/group-details/components/common/TransactionListStates';
import { NotificationItem } from '@/types/notifications';
import { cn } from '@/utils/cn';
import { ActivityCard } from '../components/ActivityCard';
import { useActivityList } from '../hooks/useActivityList';
import {
  ActivityCategoryFilter,
  getNavTarget,
  getNotificationGroup,
} from '../utils/activityHelper';

type ListElement =
  | { type: 'header'; title: string; key: string }
  | { type: 'item'; data: NotificationItem; isLastInGroup: boolean; key: string };

type SafeFlashListProps<T> = FlashListProps<T>;

const SafeFlashList = AppFlashList as unknown as React.ComponentType<
  SafeFlashListProps<ListElement>
>;

const CATEGORY_OPTIONS: FilterChipOption<ActivityCategoryFilter>[] = [
  { label: 'All', value: 'ALL' },
  { label: 'Unread', value: 'UNREAD' },
  { label: 'Transactions', value: 'TRANSACTIONS' },
  { label: 'Members', value: 'MEMBERS' },
  { label: 'Reminders', value: 'REMINDERS' },
  { label: 'Updates', value: 'UPDATES' },
];

const keyExtractor = (item: ListElement) => item.key;
const getItemType = (item: ListElement) => item.type;

const NotificationSkeleton = () => (
  <View className="bg-card flex-1">
    <SettingsSectionHeader title="Today" />
    {[1, 2, 3, 4, 5].map((i, idx) => (
      <View
        key={i}
        className={cn('flex-row items-start px-4 py-3.5', idx < 4 && 'border-border/55 border-b')}>
        <View className="bg-muted mr-3.5 h-10 w-10 rounded-full" />
        <View className="flex-1 gap-y-2 pt-0.5">
          <View className="bg-muted h-3.5 w-3/4 rounded-sm" />
          <View className="bg-muted h-3 w-1/2 rounded-sm" />
          <View className="bg-muted h-2.5 w-1/3 rounded-sm" />
        </View>
      </View>
    ))}
  </View>
);

export const ActivityScreen: React.FC = () => {
  const router = useRouter();
  const { colors, isDark } = useTheme();
  const { tabScrollStyle } = useSafeAreaPadding();
  const currentUserId = useAuthStore((state) => state.user?.id);
  const [category, setCategory] = useState<ActivityCategoryFilter>('ALL');

  const isUnreadFilter = category === 'UNREAD';

  const {
    notificationsList,
    loadedPageCount,
    isLoading,
    isRefetching,
    isError,
    error,
    refetch,
    hasNextPage,
    fetchNextPage,
    isFetchingNextPage,
    isFetchNextPageError,
    isMarkingAll,
    markRead,
    markAllRead,
  } = useActivityList(isUnreadFilter, category);

  const handleRefresh = useCallback(() => {
    void refetch();
  }, [refetch]);

  const loadMore = useCallback(() => {
    if (hasNextPage && !isFetchingNextPage) {
      void fetchNextPage({ cancelRefetch: false });
    }
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  const { handleScrollBeginDrag, handleFeedScroll } = useFeedScrollPrefetch({
    scopeKey: category,
    loadedPageCount,
    hasNextPage: Boolean(hasNextPage),
    isFetchingNextPage,
    isBackgroundRefreshing: isRefetching && !isFetchingNextPage,
    onLoadMore: loadMore,
  });

  const handlePress = useCallback(
    (notification: NotificationItem) => {
      if (!notification.read_at) {
        void markRead(notification.id);
      }
      const target = getNavTarget(notification, currentUserId);
      if (target) {
        router.push(target as Href);
      }
    },
    [currentUserId, markRead, router]
  );

  const flatData = useMemo<ListElement[]>(() => {
    const groups: Record<string, NotificationItem[]> = {
      Today: [],
      Yesterday: [],
      'This Week': [],
      Older: [],
    };

    for (const n of notificationsList) {
      groups[getNotificationGroup(n.created_at)].push(n);
    }

    const result: ListElement[] = [];
    for (const [title, items] of Object.entries(groups)) {
      if (items.length === 0) continue;
      result.push({ type: 'header', title, key: `header-${title}` });
      items.forEach((item, idx) => {
        result.push({
          type: 'item',
          data: item,
          isLastInGroup: idx === items.length - 1,
          key: `item-${item.id}`,
        });
      });
    }
    return result;
  }, [notificationsList]);

  const rightActions = (
    <AppPressable
      onPress={() => void markAllRead()}
      disabled={isMarkingAll}
      haptic="selection"
      scaleFeedback={false}
      accessibilityRole="button"
      accessibilityLabel="Mark all notifications as read"
      className={cn(
        'bg-muted h-10 w-10 items-center justify-center rounded-full',
        isMarkingAll && 'opacity-40'
      )}>
      <Ionicons name="checkmark-done-outline" size={20} color={colors.primary} />
    </AppPressable>
  );

  const renderItem = useCallback(
    ({ item }: { item: ListElement }) => {
      if (item.type === 'header') {
        return <SettingsSectionHeader title={item.title} />;
      }
      return (
        <ActivityCard
          notification={item.data}
          currentUserId={currentUserId}
          onPress={handlePress}
          isLast={item.isLastInGroup}
        />
      );
    },
    [currentUserId, handlePress]
  );

  const emptyTitle =
    category === 'UNREAD'
      ? 'All caught up!'
      : category === 'ALL'
        ? 'No notifications yet'
        : 'No matching notifications';
  const emptyDescription =
    category === 'UNREAD'
      ? 'You have no unread notifications right now.'
      : "We'll let you know when there's activity on your shared bills and groups.";

  return (
    <ScreenContainer>
      <Header
        variant="navigation"
        title="Activity"
        showBackButton={false}
        rightActions={rightActions}
        className="border-0"
      />

      <View className="bg-card border-border/55 border-b py-1">
        <FilterChipBar options={CATEGORY_OPTIONS} selectedValue={category} onSelect={setCategory} />
      </View>

      <View className="bg-card flex-1">
        {isLoading && !isRefetching ? (
          <NotificationSkeleton />
        ) : isError && notificationsList.length === 0 ? (
          <AppContainer className="py-10">
            <EmptyState
              type="error"
              title="Failed to load notifications"
              description={error?.message || 'Please check your connection and try again.'}
              actionLabel="Try Again"
              onAction={handleRefresh}
              icon="alert-circle-outline"
            />
          </AppContainer>
        ) : (
          <SafeFlashList
            data={flatData}
            extraData={isDark}
            keyExtractor={keyExtractor}
            getItemType={getItemType}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={tabScrollStyle}
            refreshControl={
              <RefreshControl
                refreshing={isRefetching}
                onRefresh={handleRefresh}
                colors={[colors.primary]}
                tintColor={isDark ? colors.white : colors.primary}
              />
            }
            onScrollBeginDrag={handleScrollBeginDrag}
            onScroll={handleFeedScroll}
            scrollEventThrottle={48}
            renderItem={renderItem}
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
            ListEmptyComponent={
              <AppContainer className="py-10">
                <EmptyState
                  title={emptyTitle}
                  description={emptyDescription}
                  icon="notifications-outline"
                />
              </AppContainer>
            }
          />
        )}
      </View>
    </ScreenContainer>
  );
};
