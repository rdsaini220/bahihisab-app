import { useMemo } from 'react';
import { useAppInfiniteQuery } from '@/core/hooks/useAppQuery';
import { queryKeys } from '@/core/constants/queryKeys';
import { GroupActivityCategoryFilter, GroupActivityLogItem } from '../types';

interface UseGroupActivityLogOptions {
  groupId: string;
  category?: GroupActivityCategoryFilter;
  searchQuery?: string;
  enabled?: boolean;
}

export const useGroupActivityLog = ({
  groupId,
  category = 'ALL',
  searchQuery = '',
  enabled = true,
}: UseGroupActivityLogOptions) => {
  const trimmedSearch = searchQuery.trim();

  const params: Record<string, string> = {
    category,
  };
  if (trimmedSearch) {
    params.q = trimmedSearch;
  }

  const query = useAppInfiniteQuery<GroupActivityLogItem[]>({
    queryKey: queryKeys.groupsDomain.activityLog(groupId, {
      category,
      q: trimmedSearch,
    }),
    endpoint: `/groups/${groupId}/activity-log`,
    limit: 25,
    policy: 'list',
    apiOptions: { params },
    queryOptions: { enabled: Boolean(groupId) && enabled, refetchOnMount: 'always' },
  });

  const logs = useMemo(
    () => query.data?.pages.flatMap((page) => page.data || []) || [],
    [query.data?.pages]
  );
  const loadedPageCount = query.data?.pages?.length ?? 0;

  const firstMeta = query.data?.pages?.[0]?.meta;
  const totalCount = typeof firstMeta?.total === 'number' ? firstMeta.total : logs.length;

  return {
    logs,
    loadedPageCount,
    totalCount,
    isLoading: query.isLoading,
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
