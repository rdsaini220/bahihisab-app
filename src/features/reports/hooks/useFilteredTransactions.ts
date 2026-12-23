import { useMemo } from 'react';
import { useAppInfiniteQuery } from '@/core/hooks/useAppQuery';
import { queryKeys } from '@/core/constants/queryKeys';
import { TransactionItem } from '@/features/group-details/types';

export type FilteredTransactionType = 'ALL' | 'EXPENSE' | 'INCOME' | 'INVESTMENT' | 'SETTLEMENT';

export type FilteredSettlementDirection = 'ALL' | 'PAID' | 'RECEIVED';

export type FilteredFlowType = 'INFLOW' | 'OUTFLOW' | 'SPEND';

export interface UseFilteredTransactionsOptions {
  groupId?: string;
  transactionType?: FilteredTransactionType;
  settlementDirection?: FilteredSettlementDirection;
  flowType?: FilteredFlowType;
  categoryId?: string;
  includeUncategorized?: boolean;
  startDate?: string;
  endDate?: string;
  searchQuery?: string;
  enabled?: boolean;
}

export const useFilteredTransactions = ({
  groupId,
  transactionType = 'ALL',
  settlementDirection = 'ALL',
  flowType,
  categoryId,
  includeUncategorized = false,
  startDate,
  endDate,
  searchQuery = '',
  enabled = true,
}: UseFilteredTransactionsOptions) => {
  const isUncategorized = categoryId === 'uncategorized';
  const rawCategoryIds = categoryId && categoryId !== 'uncategorized' ? categoryId : undefined;
  const hasMultipleCategoryIds = Boolean(rawCategoryIds && rawCategoryIds.includes(','));
  const resolvedTxnType =
    transactionType && transactionType !== 'ALL' ? transactionType : undefined;
  const resolvedSettlementDir =
    settlementDirection && settlementDirection !== 'ALL' ? settlementDirection : undefined;
  const trimmedSearch = searchQuery.trim();

  const params: Record<string, string | boolean> = {
    include_summary: true,
  };
  if (groupId) params.group_id = groupId;
  if (resolvedTxnType) params.transaction_type = resolvedTxnType;
  if (resolvedSettlementDir) params.settlement_direction = resolvedSettlementDir;
  if (flowType) params.flow_type = flowType;
  if (isUncategorized || includeUncategorized) params.uncategorized_only = true;
  if (hasMultipleCategoryIds && rawCategoryIds) {
    params.category_ids = rawCategoryIds;
  } else if (rawCategoryIds) {
    params.category_id = rawCategoryIds;
  }
  if (startDate) params.start_date = startDate;
  if (endDate) params.end_date = endDate;
  if (trimmedSearch) params.q = trimmedSearch;

  const query = useAppInfiniteQuery<TransactionItem[]>({
    queryKey: queryKeys.transactionsDomain.list({
      scope: 'filtered-drilldown',
      groupId: groupId || 'all',
      transactionType: resolvedTxnType || 'ALL',
      settlementDirection: resolvedSettlementDir || 'ALL',
      flowType: flowType || 'ALL',
      categoryId: categoryId || 'all',
      includeUncategorized,
      startDate: startDate || 'all',
      endDate: endDate || 'all',
      q: trimmedSearch,
    }),
    endpoint: '/transactions',
    limit: 30,
    policy: 'list',
    apiOptions: { params },
    queryOptions: { enabled },
  });

  const transactionsList = useMemo(
    () => query.data?.pages.flatMap((page) => page.data || []) || [],
    [query.data?.pages]
  );

  const firstMeta = query.data?.pages?.[0]?.meta;
  const totalCount =
    typeof firstMeta?.total === 'number' ? firstMeta.total : transactionsList.length;
  const serverTotalAmount =
    typeof firstMeta?.totalAmount === 'number' ? firstMeta.totalAmount : undefined;
  const serverUserShareAmount =
    typeof firstMeta?.userShareAmount === 'number' ? firstMeta.userShareAmount : undefined;

  return {
    transactionsList,
    totalCount,
    serverTotalAmount,
    serverUserShareAmount,
    isLoading: query.isLoading,
    isRefetching: query.isRefetching,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
    hasNextPage: query.hasNextPage,
    fetchNextPage: query.fetchNextPage,
    isFetchingNextPage: query.isFetchingNextPage,
  };
};
