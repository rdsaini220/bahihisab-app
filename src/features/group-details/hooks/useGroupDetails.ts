import { useQueryClient, type InfiniteData, type QueryClient } from '@tanstack/react-query';
import {
  createInfiniteNextPageParam,
  useAppInfiniteQuery,
  useAppQuery,
  type PageParamType,
} from '@/core/hooks/useAppQuery';
import { getQueryPolicyOptions } from '@/core/config/queryPolicies';
import { groupDetailsQueryKeys, queryKeys } from '@/core/constants/queryKeys';
import { httpClient } from '@/core/lib/axios';
import { useAuthStore } from '@/core/store/auth.store';
import { ApiResponse, PaginationMeta } from '@/types/common';
import { GroupDetailResponse, GroupItem, GroupType, GroupsResponse } from '@/features/groups/types';
import { TransactionsResponse } from '@/types/transactions';
import { FriendLedgerSummary, GroupBalancesData } from '../types';
import type { FeedTransactionFilter } from '../utils/feedFilterOptions';

export { groupDetailsQueryKeys };

export const GROUP_FEED_PAGE_LIMIT = 25;

export function findCachedGroupFromLists(
  queryClient: QueryClient,
  groupId: string
): GroupDetailResponse | undefined {
  if (!groupId) return undefined;

  const listKeys = [
    queryKeys.groups,
    [...queryKeys.friendsList, 'active'],
    [...queryKeys.friendsList, 'hidden'],
  ];

  for (const key of listKeys) {
    const cached = queryClient.getQueryData<InfiniteData<{ data: GroupsResponse }>>(key);
    const pages = cached?.pages;
    if (!pages) continue;
    for (const page of pages) {
      const items = page?.data;
      if (!Array.isArray(items)) continue;
      const found = items.find((item: GroupItem) => String(item.id) === String(groupId));
      if (found) {
        return {
          ...found,
          members: found.members ?? [],
        };
      }
    }
  }
  return undefined;
}

/**
 * Warms group details and page 1 of the Feed in parallel on press-in.
 * Respects React Query staleTime so already-fresh caches never re-hit the API.
 */
export function prefetchGroupDetails(queryClient: QueryClient, item: GroupItem): void {
  const { userToken, user } = useAuthStore.getState();
  if (!userToken || !item?.id) return;

  const detailPolicy = getQueryPolicyOptions('detail');
  const listPolicy = getQueryPolicyOptions('list');

  void queryClient.prefetchQuery({
    queryKey: groupDetailsQueryKeys.groupDetails(item.id),
    staleTime: detailPolicy.staleTime,
    gcTime: detailPolicy.gcTime,
    queryFn: async ({ signal }) => {
      const response = await httpClient.get<ApiResponse<GroupDetailResponse>>(
        `/groups/${item.id}`,
        { signal }
      );
      if (!response.data.success) {
        throw new Error(response.data.message || 'Request failed logically');
      }
      return response.data.data;
    },
  });

  const isFriend = item.group_type === GroupType.FRIEND;
  const myId = user?.id ? String(user.id) : '';
  const friendId = isFriend
    ? item.members?.find((m) => String(m.user_id) !== myId)?.user_id
    : undefined;

  if (isFriend && !friendId) return;

  const feedKey = friendId
    ? groupDetailsQueryKeys.friendTransactions(friendId)
    : groupDetailsQueryKeys.groupTransactions(item.id);
  const feedEndpoint = friendId
    ? `/transactions/friend/${friendId}`
    : `/transactions/group/${item.id}`;

  // Only prefetch the feed when cache is missing so stale multi-page caches never get a redundant page-1 request.
  if (queryClient.getQueryData(feedKey) !== undefined) return;

  void queryClient.prefetchInfiniteQuery<
    { data: TransactionsResponse; meta?: PaginationMeta },
    Error,
    InfiniteData<{ data: TransactionsResponse; meta?: PaginationMeta }>,
    typeof feedKey,
    PageParamType
  >({
    queryKey: feedKey,
    initialPageParam: { page: 1, cursor: null },
    getNextPageParam: createInfiniteNextPageParam<TransactionsResponse>(GROUP_FEED_PAGE_LIMIT),
    staleTime: listPolicy.staleTime,
    gcTime: listPolicy.gcTime,
    queryFn: async ({ signal }) => {
      const response = await httpClient.get<
        ApiResponse<TransactionsResponse | { items: TransactionsResponse; meta?: PaginationMeta }>
      >(feedEndpoint, {
        signal,
        params: { limit: GROUP_FEED_PAGE_LIMIT, skip: 0, page: 1 },
      });
      if (!response.data.success) {
        throw new Error(response.data.message || 'Request failed logically');
      }
      const resData = response.data;
      let extractedData = resData.data;
      let extractedMeta = resData.meta;
      if (resData.data && typeof resData.data === 'object' && 'items' in resData.data) {
        if (Array.isArray(resData.data.items)) {
          extractedData = resData.data.items;
          extractedMeta = resData.data.meta || resData.meta;
        }
      }
      return {
        data: extractedData as TransactionsResponse,
        meta: extractedMeta,
      };
    },
  });
}

export const useGroupDetailsQuery = (groupId: string) => {
  const queryClient = useQueryClient();

  return useAppQuery<GroupDetailResponse>({
    queryKey: groupDetailsQueryKeys.groupDetails(groupId),
    endpoint: `/groups/${groupId}`,
    policy: 'detail',
    queryOptions: {
      enabled: !!groupId,
      placeholderData: () => findCachedGroupFromLists(queryClient, groupId),
    },
  });
};

export const useGroupTransactionsQuery = (
  groupId: string,
  enabled: boolean = true,
  filter: FeedTransactionFilter = 'ALL'
) => {
  const isFiltered = filter !== 'ALL';
  return useAppInfiniteQuery<TransactionsResponse>({
    queryKey: isFiltered
      ? [...groupDetailsQueryKeys.groupTransactions(groupId), filter]
      : groupDetailsQueryKeys.groupTransactions(groupId),
    endpoint: `/transactions/group/${groupId}`,
    apiOptions: isFiltered ? { params: { transaction_type: filter } } : undefined,
    limit: GROUP_FEED_PAGE_LIMIT,
    policy: 'list',
    queryOptions: { enabled: !!groupId && enabled },
  });
};

export const useFriendTransactionsQuery = (
  friendId: string,
  enabled: boolean = true,
  filter: FeedTransactionFilter = 'ALL'
) => {
  const isFiltered = filter !== 'ALL';
  return useAppInfiniteQuery<TransactionsResponse>({
    queryKey: isFiltered
      ? [...groupDetailsQueryKeys.friendTransactions(friendId), filter]
      : groupDetailsQueryKeys.friendTransactions(friendId),
    endpoint: `/transactions/friend/${friendId}`,
    apiOptions: isFiltered ? { params: { transaction_type: filter } } : undefined,
    limit: GROUP_FEED_PAGE_LIMIT,
    policy: 'list',
    queryOptions: { enabled: !!friendId && enabled },
  });
};

export const useFriendLedgerQuery = (
  friendId: string,
  groupId: string,
  enabled: boolean = true
) => {
  return useAppQuery<FriendLedgerSummary>({
    queryKey: groupDetailsQueryKeys.friendLedger(friendId, groupId),
    endpoint: `/friend-ledgers/${friendId}/summary`,
    policy: 'detail',
    queryOptions: { enabled: !!friendId && enabled },
  });
};

export const useImportStatusQuery = (groupId: string, enabled: boolean = true) => {
  return useAppQuery<{
    import_id?: string;
    status: string;
    errors?: unknown[];
  }>({
    queryKey: groupDetailsQueryKeys.importStatus(groupId),
    endpoint: `/groups/import/status?group_id=${groupId}`,
    policy: 'list',
    queryOptions: { enabled: !!groupId && enabled },
  });
};

export const useGroupBalancesQuery = (groupId: string, enabled: boolean = true) => {
  return useAppQuery<GroupBalancesData>({
    queryKey: groupDetailsQueryKeys.groupBalances(groupId),
    endpoint: `/transactions/group/${groupId}/balances`,
    policy: 'detail',
    queryOptions: { enabled: !!groupId && enabled },
  });
};

/**
 * Trims cached infinite-query pages down to page 1 before a manual pull-to-refresh
 * so TanStack Query refetches only 1 page instead of N sequential cached pages.
 */
export function trimInfiniteQueryToFirstPage(
  queryClient: QueryClient,
  queryKeyPrefix: readonly unknown[]
): void {
  queryClient.setQueriesData<InfiniteData<unknown>>({ queryKey: queryKeyPrefix }, (old) => {
    if (!old || old.pages.length <= 1) return old;
    return {
      pages: old.pages.slice(0, 1),
      pageParams: old.pageParams.slice(0, 1),
    };
  });
}

export const useGroupLedgerQuery = (
  groupId: string,
  enabled: boolean = true,
  range?: { startDate?: string; endDate?: string }
) => {
  const params: Record<string, string> = {};
  if (range?.startDate) params.start_date = range.startDate;
  if (range?.endDate) params.end_date = range.endDate;

  return useAppQuery<import('../types').GroupLedgerResponse>({
    queryKey: [
      ...groupDetailsQueryKeys.groupLedger(groupId),
      range?.startDate || 'all',
      range?.endDate || 'all',
    ],
    endpoint: `/groups/${groupId}/ledger`,
    apiOptions: Object.keys(params).length > 0 ? { params } : undefined,
    policy: 'detail',
    queryOptions: { enabled: !!groupId && enabled },
  });
};
