import React, { useState, useEffect, useCallback } from 'react';
import { View } from 'react-native';
import { useAuthStore } from '@/core/store/auth.store';
import { ScreenContainer } from '@/components/ui/templates/ScreenContainer';
import { Header } from '@/components/ui/organisms/Header';
import { EmptyState } from '@/components/feedback/EmptyState';
import { SearchBar } from '@/components/ui/molecules/SearchBar';
import { useAllTransactions } from '../hooks/useAllTransactions';
import { AllTransactionsList } from '../components/AllTransactionsList';
import { TransactionLoadingState } from '@/features/group-details/components/common/TransactionListStates';
import { AppContainer } from '@/components/ui/templates/AppContainer';

interface AllTransactionsScreenProps {
  onBackPress?: () => void;
}

export const AllTransactionsScreen: React.FC<AllTransactionsScreenProps> = ({ onBackPress }) => {
  const myId = useAuthStore((state) => state.user?.id) || 'me';

  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  useEffect(() => {
    const handler = setTimeout(() => {
      if (searchInput.length === 1 || searchInput.length === 2) {
        setDebouncedSearch('');
      } else {
        setDebouncedSearch(searchInput);
      }
    }, 400);

    return () => {
      clearTimeout(handler);
    };
  }, [searchInput]);

  const {
    transactionsList,
    isLoading,
    isRefetching,
    isError,
    refetch,
    hasNextPage,
    fetchNextPage,
    isFetchingNextPage,
  } = useAllTransactions(debouncedSearch);

  const handleRefresh = useCallback(() => {
    void refetch();
  }, [refetch]);

  const loadMore = useCallback(() => {
    if (hasNextPage && !isFetchingNextPage && !isRefetching) {
      void fetchNextPage();
    }
  }, [hasNextPage, isFetchingNextPage, isRefetching, fetchNextPage]);

  return (
    <ScreenContainer>
      <Header
        variant="navigation"
        title="All Transactions"
        showBackButton
        onBackPress={onBackPress}
        className="bg-background border-0"
      />
      <AppContainer className="pt-1 pb-2.5">
        <SearchBar
          value={searchInput}
          onChangeText={setSearchInput}
          placeholder="Search transactions..."
          onClear={() => setSearchInput('')}
        />
      </AppContainer>
      <View className="flex-1">
        {isLoading && !isRefetching && transactionsList.length === 0 ? (
          <TransactionLoadingState />
        ) : isError ? (
          <AppContainer className="py-6">
            <EmptyState
              title="Failed to Load"
              description="There was a problem loading your transactions. Please check your connection."
              actionLabel="Try Again"
              onAction={refetch}
              icon="alert-circle-outline"
              type="error"
            />
          </AppContainer>
        ) : (
          <AllTransactionsList
            transactionsItems={transactionsList}
            isTransactionsLoading={isLoading}
            myId={myId}
            isRefetching={isRefetching}
            isFetchingNextPage={isFetchingNextPage}
            onRefresh={handleRefresh}
            onLoadMore={loadMore}
            scrollEnabled={true}
          />
        )}
      </View>
    </ScreenContainer>
  );
};
