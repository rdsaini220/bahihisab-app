import React, { useState, useCallback, useRef, useEffect } from 'react';
import { View, RefreshControl, BackHandler } from 'react-native';
import { isAxiosError } from 'axios';
import { useLocalSearchParams, useRouter, useNavigation } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { routes } from '@/core/navigation/routes';
import { useAuthStore } from '@/core/store/auth.store';
import { ScreenContainer } from '@/components/ui/templates/ScreenContainer';
import { Header } from '@/components/ui/organisms/Header';
import { Button } from '@/components/ui/atoms/Button';
import { EmptyState } from '@/components/feedback/EmptyState';
import { useTheme } from '@/core/hooks/useTheme';
import { logger } from '@/core/lib/logger';

import { useTransactionDetailsQuery } from '../hooks/useTransactionDetails';
import { transactionHistoryQueryKeys } from '../hooks/useTransactionHistory';
import { TransactionDetailsContent } from '../components/details/TransactionDetailsContent';
import { TransactionDetailsSkeleton } from '../components/common/TransactionDetailsSkeleton';
import { TransactionHeaderActions } from '../components/common/TransactionHeaderActions';
import { TransactionHistorySheet } from '../components/history/TransactionHistorySheet';
import { BottomSheetModal } from '@gorhom/bottom-sheet';

import { ScreenFooter } from '@/components/ui/templates/ScreenFooter';

export const TransactionDetailsScreen: React.FC = () => {
  const router = useRouter();
  const navigation = useNavigation();
  const queryClient = useQueryClient();
  const { colors, isDark } = useTheme();
  const params = useLocalSearchParams<{
    transactionId?: string | string[];
    id?: string | string[];
  }>();
  const rawId = params.transactionId ?? params.id;
  const transactionId = Array.isArray(rawId) ? rawId[0] : (rawId ? String(rawId).trim() : '');

  const handleBack = useCallback(() => {
    const navState = navigation.getState();
    const canLocalGoBack = Boolean(
      router.canGoBack() && navigation.canGoBack() && navState && navState.index > 0
    );

    if (canLocalGoBack) {
      try {
        navigation.goBack();
      } catch (err) {
        logger.warn('[TransactionDetailsScreen] navigation.goBack() failed, navigating home:', err);
        router.replace(routes.tabs.home);
      }
    } else {
      router.replace(routes.tabs.home);
    }
  }, [navigation, router]);

  useEffect(() => {
    const onHardwareBack = () => {
      handleBack();
      return true;
    };
    const subscription = BackHandler.addEventListener('hardwareBackPress', onHardwareBack);
    return () => subscription.remove();
  }, [handleBack]);

  const { user } = useAuthStore();
  const myId = user?.id || 'me';

  const historySheetRef = useRef<BottomSheetModal | null>(null);

  const [isManualRefreshing, setIsManualRefreshing] = useState(false);

  // Fetch transaction details
  const {
    data: transaction,
    isLoading,
    isError,
    error,
    refetch,
    isRefetching,
  } = useTransactionDetailsQuery(transactionId);

  const handleRefresh = useCallback(async () => {
    if (!transactionId) return;
    setIsManualRefreshing(true);
    try {
      await Promise.all([
        refetch(),
        queryClient.invalidateQueries({
          queryKey: transactionHistoryQueryKeys.byTransaction(transactionId),
          refetchType: 'all',
        }),
      ]);
    } catch (err) {
      logger.error('Failed to refresh transaction details & history:', err);
    } finally {
      setIsManualRefreshing(false);
    }
  }, [transactionId, refetch, queryClient]);

  const isRefreshing = isManualRefreshing || isRefetching;
  const httpStatus = isAxiosError(error) ? error.response?.status : undefined;
  const errorMessage = error?.message ?? '';
  const isDeletedOrMissing =
    !isError ||
    httpStatus === 404 ||
    httpStatus === 410 ||
    /not found|deleted/i.test(errorMessage);
  const isExplicitlyDeleted =
    httpStatus === 410 || /deleted|हटा दिया गया/i.test(errorMessage);

  const refreshControl = (
    <RefreshControl
      refreshing={isRefreshing}
      onRefresh={handleRefresh}
      tintColor={isDark ? colors.white : colors.primary}
      colors={[colors.primary]}
    />
  );

  return (
    <ScreenContainer>
      {/* 1. Header */}
      <Header
        variant="navigation"
        title="Transaction Details"
        showBackButton
        onBackPress={handleBack}
        rightActions={
          transaction ? <TransactionHeaderActions transaction={transaction} /> : undefined
        }
      />

      {/* 2. Content */}
      <View className="flex-1">
        {isLoading && !transaction ? (
          <TransactionDetailsSkeleton />
        ) : !transaction ? (
          <View className="flex-1 px-4 pt-4">
            <EmptyState
              title={
                isDeletedOrMissing
                  ? isExplicitlyDeleted
                    ? 'Transaction Deleted'
                    : 'Transaction Not Available'
                  : 'Failed to load transaction'
              }
              description={
                isDeletedOrMissing
                  ? isExplicitlyDeleted
                    ? 'This transaction was deleted and is no longer available.'
                    : 'This transaction was deleted or is no longer available.'
                  : errorMessage || 'Something went wrong while loading this transaction.'
              }
              actionLabel={isDeletedOrMissing ? 'Go Back' : 'Try Again'}
              onAction={isDeletedOrMissing ? handleBack : handleRefresh}
              buttonVariant={isDeletedOrMissing ? 'primary' : 'secondary'}
              icon={isDeletedOrMissing ? 'trash-outline' : 'alert-circle-outline'}
              type="error"
            />
            {!isDeletedOrMissing && (
              <Button
                label="Go Back"
                variant="outline"
                onPress={handleBack}
                className="mt-4 self-center w-full max-w-[200px] h-11 rounded-full"
              />
            )}
          </View>
        ) : (
          <TransactionDetailsContent
            transaction={transaction}
            myId={myId}
            refreshControl={refreshControl}
          />
        )}
      </View>

      {/* 3. Sticky Bottom Action */}
      {transaction && (
        <ScreenFooter className="flex-row gap-3 pt-4">
          <Button
            label="History"
            variant="secondary"
            onPress={() => historySheetRef.current?.present()}
            className="h-13 flex-1"
          />
          <Button label="Go Back" onPress={handleBack} className="h-13 flex-1" />
        </ScreenFooter>
      )}

      {transaction && (
        <TransactionHistorySheet sheetRef={historySheetRef} transactionId={transaction.id} />
      )}
    </ScreenContainer>
  );
};
