import React, { useCallback, useMemo, useState } from 'react';
import { RefreshControl, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

import { EmptyState } from '@/components/feedback/EmptyState';
import { AppPressable } from '@/components/ui/atoms/AppPressable';
import { FilterChipBar, type FilterChipOption } from '@/components/ui/molecules/FilterChipBar';
import { SearchBar } from '@/components/ui/molecules/SearchBar';
import { AppFlashList } from '@/components/ui/organisms/AppFlashList';
import { Header } from '@/components/ui/organisms/Header';
import { AppContainer } from '@/components/ui/templates/AppContainer';
import { ScreenContainer } from '@/components/ui/templates/ScreenContainer';
import { useDebounce } from '@/core/hooks/useDebounce';
import { useSafeAreaPadding } from '@/core/hooks/useSafeAreaPadding';
import { useTheme } from '@/core/hooks/useTheme';
import { routes } from '@/core/navigation/routes';
import { useAuthStore } from '@/core/store/auth.store';
import { useFeedScrollPrefetch } from '@/features/group-details/components/common/DetailsFlashList';
import { FeedPaginationHeader } from '@/features/group-details/components/common/TransactionListStates';
import { GroupCard } from '@/features/groups/components/GroupCard';
import { GroupListSkeleton } from '@/features/groups/components/GroupListSkeleton';
import { GroupItem } from '@/features/groups/types';
import { useFriendsList } from '../hooks/useFriendsList';
import { enrichFriendItem } from '../utils/friendHelper';

type FriendFilter = 'active' | 'hidden';

const FRIEND_FILTER_OPTIONS: FilterChipOption<FriendFilter>[] = [
  { label: 'All Friends', value: 'active' },
  { label: 'Hidden Friends', value: 'hidden' },
];

const groupKeyExtractor = (item: GroupItem) => item.id;

// 16px row padding + 48px avatar + 14px gap = 78px (WhatsApp/GPay inset divider)
const FriendRowSeparator = () => (
  <View className="bg-card">
    <View className="border-border/55 ml-[78px] border-b" />
  </View>
);

export interface FriendsScreenProps {
  customTitle?: React.ReactNode;
  hideHeader?: boolean;
}

export const FriendsScreen: React.FC<FriendsScreenProps> = ({
  customTitle,
  hideHeader = false,
}) => {
  const router = useRouter();
  const { colors, isDark } = useTheme();
  const { tabScrollStyle } = useSafeAreaPadding();
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const [filter, setFilter] = useState<FriendFilter>('active');
  const myId = useAuthStore((state) => state.user?.id);
  const showHidden = filter === 'hidden';

  const {
    friendsList,
    loadedPageCount,
    isLoading,
    isRefetching,
    isError,
    refetch,
    hasNextPage,
    fetchNextPage,
    isFetchingNextPage,
    isFetchNextPageError,
  } = useFriendsList(showHidden, debouncedSearch);

  const handleRefresh = useCallback(() => {
    void refetch();
  }, [refetch]);

  const loadMore = useCallback(() => {
    if (hasNextPage && !isFetchingNextPage) {
      void fetchNextPage({ cancelRefetch: false });
    }
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  const { handleScrollBeginDrag, handleFeedScroll } = useFeedScrollPrefetch({
    scopeKey: `friends-list:${filter}:${debouncedSearch.trim().toLowerCase()}`,
    loadedPageCount,
    hasNextPage: Boolean(hasNextPage),
    isFetchingNextPage,
    isBackgroundRefreshing: isRefetching && !isFetchingNextPage,
    onLoadMore: loadMore,
  });

  const enrichedFriends = useMemo(
    () => friendsList.map((item) => enrichFriendItem(item, myId)),
    [friendsList, myId]
  );

  const handleSelect = useCallback(
    (item: GroupItem) => {
      const friendId = item.members?.find((member) => member.user_id !== myId)?.user_id || '';
      router.push(
        routes.group.detail(item.id, {
          groupType: item.group_type,
          friendId,
          friendPhone: item.friend_phone || undefined,
        })
      );
    },
    [router, myId]
  );

  const renderItem = useCallback(
    ({ item }: { item: GroupItem }) => (
      <GroupCard item={item} onSelect={handleSelect} showDivider={false} />
    ),
    [handleSelect]
  );

  const rightActions = (
    <AppPressable
      onPress={() => router.push(routes.contacts.list({ mode: 'addFriend' }))}
      haptic="selection"
      scaleFeedback={false}
      accessibilityRole="button"
      accessibilityLabel="Add friend"
      className="bg-primary h-10 w-10 items-center justify-center rounded-full">
      <Ionicons name="person-add" size={18} color={colors.white} />
    </AppPressable>
  );

  return (
    <ScreenContainer>
      {!hideHeader && (
        <Header
          variant="navigation"
          title={customTitle || 'Friends'}
          showBackButton={false}
          rightActions={rightActions}
          className="border-0"
        />
      )}

      <View className="bg-card border-border/55 border-b pt-2 pb-1">
        <View className="px-4 pb-1">
          <SearchBar
            placeholder="Search name or number..."
            value={search}
            onChangeText={setSearch}
            onClear={() => setSearch('')}
            maxLength={50}
            className="bg-muted h-11 border-0"
          />
        </View>
        <FilterChipBar
          options={FRIEND_FILTER_OPTIONS}
          selectedValue={filter}
          onSelect={setFilter}
        />
      </View>

      <View className="bg-card flex-1">
        {isLoading && !isRefetching ? (
          <GroupListSkeleton />
        ) : (
          <AppFlashList<GroupItem>
            data={enrichedFriends}
            extraData={isDark}
            keyExtractor={groupKeyExtractor}
            ItemSeparatorComponent={FriendRowSeparator}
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
                label="Load more friends"
                icon="chevron-down-outline"
              />
            }
            ListEmptyComponent={
              <AppContainer className="py-10">
                {isError ? (
                  <EmptyState
                    title="Failed to Load"
                    description="There was a problem loading your friends. Please check your connection."
                    actionLabel="Try Again"
                    onAction={handleRefresh}
                    icon="alert-circle-outline"
                    type="error"
                  />
                ) : search ? (
                  <EmptyState
                    title="No Search Results"
                    description={`We couldn't find any friends matching "${search}".`}
                    icon="search-outline"
                  />
                ) : showHidden ? (
                  <EmptyState
                    title="No Hidden Friends"
                    description="Friends you hide from your active list will appear here."
                    icon="eye-off-outline"
                  />
                ) : (
                  <EmptyState
                    title="No Friends Found"
                    description="Add friends to start splitting expenses directly."
                    actionLabel="Add Friend"
                    onAction={() => router.push(routes.contacts.list({ mode: 'addFriend' }))}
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
