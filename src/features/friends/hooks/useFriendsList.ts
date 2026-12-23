import { useMemo } from 'react';
import { useAppInfiniteQuery } from '@/core/hooks/useAppQuery';
import { queryKeys } from '@/core/constants/queryKeys';
import { GroupsResponse } from '@/features/groups/types';

export const useFriendsList = (isHidden = false, searchQuery: string = '') => {
  const trimmedQ = searchQuery.trim().slice(0, 50);
  const baseKey = [...queryKeys.friendsList, isHidden ? 'hidden' : 'active'] as const;
  const query = useAppInfiniteQuery<GroupsResponse>({
    queryKey: trimmedQ ? [...baseKey, { q: trimmedQ }] : baseKey,
    endpoint: `/groups/friends?is_hidden=${isHidden}`,
    apiOptions: trimmedQ ? { params: { q: trimmedQ } } : undefined,
    limit: 25,
    policy: 'list',
  });

  const friendsList = useMemo(
    () => query.data?.pages.flatMap((page) => page.data || []) || [],
    [query.data?.pages]
  );
  const loadedPageCount = query.data?.pages?.length ?? 0;

  return {
    friendsList,
    loadedPageCount,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    isRefetching: query.isRefetching,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
    hasNextPage: query.hasNextPage,
    fetchNextPage: query.fetchNextPage,
    isFetchingNextPage: query.isFetchingNextPage,
    isFetchNextPageError: query.isFetchNextPageError,
  };
};
