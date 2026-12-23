import { useMemo } from 'react';
import { useAppInfiniteQuery } from '@/core/hooks/useAppQuery';
import { queryKeys } from '@/core/constants/queryKeys';
import { TransactionItem } from '@/features/group-details/types';

// removed interface AllTransactionsResponse

export const useAllTransactions = (searchQuery: string = '') => {
  const query = useAppInfiniteQuery<TransactionItem[]>({
    queryKey: queryKeys.allTransactions(searchQuery),
    endpoint: '/transactions/all',
    limit: 40,
    policy: 'list',
    apiOptions: { params: searchQuery ? { q: searchQuery } : {} },
  });

  const transactionsList = useMemo(
    () => query.data?.pages.flatMap((page) => page.data || []) || [],
    [query.data?.pages]
  );

  return {
    transactionsList,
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
