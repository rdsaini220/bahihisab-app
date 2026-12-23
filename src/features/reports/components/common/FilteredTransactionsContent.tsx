import React, { useCallback, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Defs, LinearGradient as SvgGradient, Path, Stop } from 'react-native-svg';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppContainer } from '@/components/ui/templates/AppContainer';
import { Text } from '@/components/ui/atoms/Text';
import { AppPressable } from '@/components/ui/atoms/AppPressable';
import { StatusPill, StatusPillTone } from '@/components/ui/atoms/StatusPill';
import { EmptyState } from '@/components/feedback/EmptyState';
import { AllTransactionsList } from '@/features/all-transactions/components/AllTransactionsList';
import { TransactionLoadingState } from '@/features/group-details/components/common/TransactionListStates';
import { TransactionItem } from '@/features/group-details/types';
import { useAuthStore } from '@/core/store/auth.store';
import { useUIStore } from '@/core/store/ui.store';
import { useTheme } from '@/core/hooks/useTheme';
import { formatCurrency } from '@/utils/currency';
import {
  FilteredFlowType,
  FilteredSettlementDirection,
  FilteredTransactionType,
  useFilteredTransactions,
} from '../../hooks/useFilteredTransactions';

export interface FilteredTransactionsFilterInput {
  title?: string;
  groupId?: string;
  groupName?: string;
  transactionType?: FilteredTransactionType;
  settlementDirection?: FilteredSettlementDirection;
  flowType?: FilteredFlowType;
  categoryId?: string;
  includeUncategorized?: string;
  categoryName?: string;
  expectedTotal?: string;
  yourShareTotal?: string;
  netBalanceAmount?: string;
  startDate?: string;
  endDate?: string;
  periodLabel?: string;
}

interface FilteredTransactionsContentProps {
  filters: FilteredTransactionsFilterInput;
  onClose: () => void;
  onSelectTransaction?: (item: TransactionItem) => void;
  enabled?: boolean;
}

function parseOptionalNumber(raw?: string): number | undefined {
  if (!raw) return undefined;
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? parsed : undefined;
}

export const FilteredTransactionsContent: React.FC<FilteredTransactionsContentProps> = ({
  filters,
  onClose,
  onSelectTransaction,
  enabled = true,
}) => {
  const { colors, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const myId = useAuthStore((state) => state.user?.id) || 'me';
  const isBalanceHidden = useUIStore((state) => state.isBalanceHidden);

  const transactionType: FilteredTransactionType = filters.transactionType || 'ALL';
  const settlementDirection: FilteredSettlementDirection = filters.settlementDirection || 'ALL';
  const flowType = filters.flowType;

  const {
    transactionsList,
    totalCount,
    serverTotalAmount,
    serverUserShareAmount,
    isLoading,
    isRefetching,
    isError,
    refetch,
    hasNextPage,
    fetchNextPage,
    isFetchingNextPage,
  } = useFilteredTransactions({
    groupId: filters.groupId || undefined,
    transactionType,
    settlementDirection,
    flowType,
    categoryId: filters.categoryId || undefined,
    includeUncategorized: filters.includeUncategorized === 'true',
    startDate: filters.startDate || undefined,
    endDate: filters.endDate || undefined,
    enabled,
  });

  const handleRefresh = useCallback(() => {
    void refetch();
  }, [refetch]);

  const loadMore = useCallback(() => {
    if (hasNextPage && !isFetchingNextPage && !isRefetching) {
      void fetchNextPage();
    }
  }, [hasNextPage, isFetchingNextPage, isRefetching, fetchNextPage]);

  const expectedTotalNumber = parseOptionalNumber(filters.expectedTotal);
  const yourShareNumber = parseOptionalNumber(filters.yourShareTotal);
  const netBalanceNumber = parseOptionalNumber(filters.netBalanceAmount);

  const reconciledServerTotal = useMemo(() => {
    if (!filters.groupId && serverUserShareAmount !== undefined) {
      return serverUserShareAmount;
    }
    return serverTotalAmount;
  }, [filters.groupId, serverUserShareAmount, serverTotalAmount]);

  const displayTotalAmount = useMemo(() => {
    if (!filters.groupId && serverUserShareAmount !== undefined) {
      return serverUserShareAmount;
    }
    if (expectedTotalNumber !== undefined) {
      return expectedTotalNumber;
    }
    return reconciledServerTotal ?? 0;
  }, [filters.groupId, serverUserShareAmount, expectedTotalNumber, reconciledServerTotal]);

  const isSplitDifferenceVisible = useMemo(() => {
    if (netBalanceNumber !== undefined || serverTotalAmount === undefined) {
      return false;
    }
    return Math.abs(serverTotalAmount - displayTotalAmount) >= 1;
  }, [netBalanceNumber, serverTotalAmount, displayTotalAmount]);

  const semanticStyle = useMemo<{
    pillTone: StatusPillTone;
    label: string;
    icon: React.ComponentProps<typeof Ionicons>['name'];
  }>(() => {
    if (flowType === 'INFLOW') {
      return {
        pillTone: 'income',
        label: 'Total Inflow',
        icon: 'arrow-down-circle-outline',
      };
    }
    if (flowType === 'OUTFLOW') {
      return {
        pillTone: 'expense',
        label: 'Total Outflow',
        icon: 'arrow-up-circle-outline',
      };
    }
    if (flowType === 'SPEND') {
      return {
        pillTone: 'expense',
        label: 'Group Spending',
        icon: 'trending-down-outline',
      };
    }
    if (transactionType === 'INCOME' || settlementDirection === 'RECEIVED') {
      return {
        pillTone: 'income',
        label: settlementDirection === 'RECEIVED' ? 'Settled Received' : 'Income',
        icon: 'arrow-down-circle-outline',
      };
    }
    if (transactionType === 'EXPENSE' || settlementDirection === 'PAID') {
      return {
        pillTone: 'expense',
        label: settlementDirection === 'PAID' ? 'Settled Paid' : 'Expense',
        icon: 'arrow-up-circle-outline',
      };
    }
    if (transactionType === 'INVESTMENT') {
      return {
        pillTone: 'investment',
        label: 'Investment',
        icon: 'trending-up-outline',
      };
    }
    return {
      pillTone: 'primary',
      label: 'All Transactions',
      icon: 'receipt-outline',
    };
  }, [flowType, transactionType, settlementDirection]);

  const resolvedTitle =
    filters.title || filters.categoryName || semanticStyle.label || 'Transactions';
  const periodText = filters.periodLabel || 'All Time';
  const resolvedSubtitle = filters.groupName ? `${filters.groupName} · ${periodText}` : periodText;

  const surface = isDark ? colors.dark.card : colors.card;
  const closeIconColor = isDark ? colors.white : colors.foreground;

  return (
    <View
      className="bg-background flex-1"
      style={{
        paddingTop: insets.top > 0 ? insets.top + 8 : 18,
      }}>
      {/* DatePickerModal-style PageSheet Header: Bold title left + Circular X close right */}
      <View className="flex-row items-center justify-between px-5 pb-3">
        <View className="min-w-0 flex-1 pr-3">
          <Text size="s2" numberOfLines={1} className="text-foreground font-bold">
            {resolvedTitle}
          </Text>
          <Text size="l2" variant="muted" numberOfLines={1} className="mt-0.5">
            {resolvedSubtitle}
          </Text>
        </View>
        <AppPressable
          onPress={onClose}
          hitSlop={8}
          className="bg-muted h-8 w-8 items-center justify-center rounded-full">
          <Ionicons name="close" size={20} color={closeIconColor} />
        </AppPressable>
      </View>

      {/* Hero Total Summary Card (neutral text-foreground amount for crisp readability in Light & Dark modes) */}
      <AppContainer className="pt-1 pb-2">
        <View className="border-border/50 bg-card overflow-hidden rounded-xl border">
          <LinearGradient
            colors={
              isDark
                ? [colors.secondary, colors.dark.card, colors.secondary]
                : [`${colors.primary}0D`, colors.card, `${colors.success}10`]
            }
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.heroCard}>
            <View
              pointerEvents="none"
              style={StyleSheet.absoluteFill}
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants">
              <Svg
                width="100%"
                height="100%"
                viewBox="0 0 360 170"
                preserveAspectRatio="xMidYMid slice">
                <Defs>
                  <SvgGradient id="filteredHeroLeaf" x1="0" y1="0" x2="1" y2="1">
                    <Stop
                      offset="0"
                      stopColor={colors.success}
                      stopOpacity={isDark ? 0.12 : 0.18}
                    />
                    <Stop offset="1" stopColor={colors.primary} stopOpacity="0.02" />
                  </SvgGradient>
                </Defs>
                <Path
                  d="M190 170 C255 138 330 120 360 95 L360 170 Z"
                  fill={colors.success}
                  opacity={0.04}
                />
                <Path
                  d="M275 170 C266 122 292 86 338 78 C332 124 308 156 275 170 Z"
                  fill="url(#filteredHeroLeaf)"
                />
                <Path
                  d="M275 170 Q300 125 328 94"
                  stroke={surface}
                  strokeWidth="1"
                  opacity={0.28}
                  fill="none"
                />
              </Svg>
            </View>

            <View className="flex-row items-center justify-between gap-x-2">
              <StatusPill
                label={semanticStyle.label}
                tone={semanticStyle.pillTone}
                icon={semanticStyle.icon}
                size="xs"
              />

              <StatusPill label={periodText} tone="neutral" size="xs" />
            </View>

            <View className="mt-2.5 flex-row items-baseline justify-between gap-x-2">
              <Text
                numberOfLines={1}
                className="text-foreground text-2xl font-black tracking-tight">
                {isBalanceHidden ? '••••••' : formatCurrency(displayTotalAmount)}
              </Text>

              <Text size="l2" variant="muted" className="font-semibold">
                {totalCount} {totalCount === 1 ? 'transaction' : 'transactions'}
              </Text>
            </View>

            {(yourShareNumber !== undefined ||
              netBalanceNumber !== undefined ||
              isSplitDifferenceVisible) && (
              <View className="border-border/35 mt-2.5 flex-row flex-wrap items-center gap-2 border-t pt-2">
                {netBalanceNumber !== undefined && (
                  <StatusPill
                    label={`Net Balance: ${
                      isBalanceHidden
                        ? '••••••'
                        : `${netBalanceNumber > 0 ? '+' : netBalanceNumber < 0 ? '-' : ''}${formatCurrency(Math.abs(netBalanceNumber))}`
                    }`}
                    tone={netBalanceNumber >= 0 ? 'income' : 'expense'}
                    size="xs"
                  />
                )}
                {yourShareNumber !== undefined && (
                  <StatusPill
                    label={`Your Share: ${isBalanceHidden ? '••••••' : formatCurrency(yourShareNumber)}`}
                    tone="primary"
                    size="xs"
                  />
                )}
                {isSplitDifferenceVisible && serverTotalAmount !== undefined && (
                  <StatusPill
                    label={`Total Bill Value: ${isBalanceHidden ? '••••••' : formatCurrency(serverTotalAmount)}`}
                    tone="neutral"
                    size="xs"
                  />
                )}
              </View>
            )}
          </LinearGradient>
        </View>
      </AppContainer>

      {/* Transactions List */}
      <View className="flex-1">
        {isLoading && !isRefetching && transactionsList.length === 0 ? (
          <TransactionLoadingState />
        ) : isError ? (
          <AppContainer className="py-6">
            <EmptyState
              title="Failed to Load Transactions"
              description="Could not fetch matching transactions for this report filter."
              actionLabel="Try Again"
              onAction={handleRefresh}
              icon="alert-circle-outline"
              type="error"
            />
          </AppContainer>
        ) : transactionsList.length === 0 ? (
          <AppContainer className="py-6">
            <EmptyState
              title="No Transactions Found"
              description={`No ${semanticStyle.label.toLowerCase()} transactions recorded in ${periodText}.`}
              actionLabel="Close"
              onAction={onClose}
              icon="receipt-outline"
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
            onTransactionPress={onSelectTransaction}
          />
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  heroCard: {
    padding: 14,
    position: 'relative',
  },
});
