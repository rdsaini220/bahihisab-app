import React, { useCallback, useState } from 'react';
import { RefreshControl, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

import { EmptyState } from '@/components/feedback/EmptyState';
import { AppPressable } from '@/components/ui/atoms/AppPressable';
import { SearchBar } from '@/components/ui/molecules/SearchBar';
import { AppFlashList } from '@/components/ui/organisms/AppFlashList';
import { Header } from '@/components/ui/organisms/Header';
import { AppContainer } from '@/components/ui/templates/AppContainer';
import { ScreenContainer } from '@/components/ui/templates/ScreenContainer';
import { useDebounce } from '@/core/hooks/useDebounce';
import { useSafeAreaPadding } from '@/core/hooks/useSafeAreaPadding';
import { useTheme } from '@/core/hooks/useTheme';
import { routes } from '@/core/navigation/routes';
import { useFeedScrollPrefetch } from '@/features/group-details/components/common/DetailsFlashList';
import { FeedPaginationHeader } from '@/features/group-details/components/common/TransactionListStates';
import { GroupItem } from '@/features/groups/types';
import { GroupCard } from '../components/GroupCard';
import { GroupListSkeleton } from '../components/GroupListSkeleton';
import { useGroupsList } from '../hooks/useGroupsList';

const groupKeyExtractor = (item: GroupItem) => item.id;

// 16px row padding + 48px avatar + 14px gap = 78px (WhatsApp/GPay inset divider)
const GroupRowSeparator = () => (
  <View className="bg-card">
    <View className="border-border/55 ml-[78px] border-b" />
  </View>
);

export interface GroupsScreenProps {
  customTitle?: React.ReactNode;
  hideHeader?: boolean;
}

export const GroupsScreen: React.FC<GroupsScreenProps> = ({ customTitle, hideHeader }) => {
  const router = useRouter();
  const { colors, isDark } = useTheme();
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const { tabScrollStyle } = useSafeAreaPadding();

  const {
    groupsList,
    loadedPageCount,
    isLoading,
    isRefetching,
    isError,
    refetch,
    hasNextPage,
    fetchNextPage,
    isFetchingNextPage,
    isFetchNextPageError,
  } = useGroupsList(debouncedSearch);

  const handleRefresh = useCallback(() => {
    void refetch();
  }, [refetch]);

  const loadMore = useCallback(() => {
    if (hasNextPage && !isFetchingNextPage) {
      void fetchNextPage({ cancelRefetch: false });
    }
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  const { handleScrollBeginDrag, handleFeedScroll } = useFeedScrollPrefetch({
    scopeKey: `groups-list:${debouncedSearch.trim().toLowerCase()}`,
    loadedPageCount,
    hasNextPage: Boolean(hasNextPage),
    isFetchingNextPage,
    isBackgroundRefreshing: isRefetching && !isFetchingNextPage,
    onLoadMore: loadMore,
  });

  const handleSelect = useCallback(
    (item: GroupItem) => {
      router.push(routes.group.detail(item.id));
    },
    [router]
  );

  const renderItem = useCallback(
    ({ item }: { item: GroupItem }) => (
      <GroupCard item={item} onSelect={handleSelect} showDivider={false} />
    ),
    [handleSelect]
  );

  const rightActions = (
    <AppPressable
      onPress={() => router.push(routes.group.create)}
      haptic="selection"
      scaleFeedback={false}
      accessibilityRole="button"
      accessibilityLabel="Create group"
      className="bg-primary h-10 w-10 items-center justify-center rounded-full">
      <Ionicons name="add" size={22} color={colors.white} />
    </AppPressable>
  );

  return (
    <ScreenContainer>
      {!hideHeader && (
        <Header
          variant="navigation"
          title={customTitle || 'Groups'}
          showBackButton={false}
          rightActions={rightActions}
          className="border-0"
        />
      )}

      <View className="bg-card border-border/55 border-b px-4 pt-2 pb-3">
        <SearchBar
          placeholder="Search groups..."
          value={search}
          onChangeText={setSearch}
          onClear={() => setSearch('')}
          maxLength={50}
          className="bg-muted h-11 border-0"
        />
      </View>

      <View className="bg-card flex-1">
        {isLoading && !isRefetching ? (
          <GroupListSkeleton />
        ) : (
          <AppFlashList<GroupItem>
            data={groupsList}
            extraData={isDark}
            keyExtractor={groupKeyExtractor}
            ItemSeparatorComponent={GroupRowSeparator}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={tabScrollStyle}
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
            renderItem={renderItem}
            ListFooterComponent={
              <FeedPaginationHeader
                isFetching={isFetchingNextPage}
                hasMore={Boolean(hasNextPage)}
                isError={isFetchNextPageError}
                onLoadMore={loadMore}
                label="Load more groups"
                icon="chevron-down-outline"
              />
            }
            ListEmptyComponent={
              <AppContainer className="py-10">
                {isError ? (
                  <EmptyState
                    title="Failed to Load"
                    description="There was a problem loading your groups. Please check your connection."
                    actionLabel="Try Again"
                    onAction={handleRefresh}
                    icon="alert-circle-outline"
                    type="error"
                  />
                ) : search ? (
                  <EmptyState
                    title="No Search Results"
                    description={`We couldn't find any groups matching "${search}".`}
                    icon="search-outline"
                  />
                ) : (
                  <EmptyState
                    title="No Groups Found"
                    description="Create a group to start tracking expenses with your friends."
                    actionLabel="Create Group"
                    onAction={() => router.push(routes.group.create)}
                    icon="people-outline"
                  />
                )}
              </AppContainer>
            }
          />
        )}
      </View>
    </ScreenContainer>
  );
};
