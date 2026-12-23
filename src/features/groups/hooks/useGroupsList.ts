import { useMemo } from 'react';
import { useAppInfiniteQuery, useAppQuery } from '@/core/hooks/useAppQuery';
import { queryKeys } from '@/core/constants/queryKeys';
import { GroupsResponse, MyGroupItem } from '../types';

export const useGroupsList = (searchQuery: string = '') => {
  const trimmedQ = searchQuery.trim().slice(0, 50);
  const query = useAppInfiniteQuery<GroupsResponse>({
    queryKey: trimmedQ ? [...queryKeys.groups, { q: trimmedQ }] : queryKeys.groups,
    endpoint: '/groups',
    apiOptions: trimmedQ ? { params: { q: trimmedQ } } : undefined,
    limit: 25,
    policy: 'list',
  });

  const groupsList = useMemo(
    () => query.data?.pages.flatMap((page) => page.data || []) || [],
    [query.data?.pages]
  );
  const loadedPageCount = query.data?.pages?.length ?? 0;

  return {
    groupsList,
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

export const useMyGroups = () => {
  const { data, isLoading, refetch } = useAppQuery<MyGroupItem[]>({
    queryKey: queryKeys.myGroups,
    endpoint: '/groups/my-groups',
    policy: 'list',
  });

  const groupsList = useMemo(() => {
    return Array.isArray(data) ? data : [];
  }, [data]);

  return {
    groupsList,
    isLoading,
    refetch,
  };
};
