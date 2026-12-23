import React, { memo, useCallback } from 'react';
import { View, Pressable, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Defs, LinearGradient as SvgGradient, Path, Stop } from 'react-native-svg';
import * as Haptics from 'expo-haptics';
import { useTheme } from '@/core/hooks/useTheme';
import { useUIStore } from '@/core/store/ui.store';
import { Text } from '@/components/ui/atoms/Text';
import { AppContainer } from '@/components/ui/templates/AppContainer';
import { EmptyState } from '@/components/feedback/EmptyState';
import { Skeleton } from '@/components/feedback/Skeleton';
import { formatNumber } from '@/utils/formatNumber';
import { cn } from '@/utils/cn';
import { DashboardResponse } from '../types';
import { SummaryStatItem } from './SummaryStatItem';

interface SummaryCardProps {
  data?: DashboardResponse;
  isDashboardLoading?: boolean;
  isError?: boolean;
  errorMessage?: string;
  onRetry?: () => void;
  onPressReports?: () => void;
}

export const SummaryCard = memo(
  ({
    data,
    isDashboardLoading,
    isError,
    errorMessage,
    onRetry,
    onPressReports,
  }: SummaryCardProps) => {
    const { colors, isDark } = useTheme();
    const isBalanceHidden = useUIStore((s) => s.isBalanceHidden);
    const toggleBalanceHidden = useUIStore((s) => s.toggleBalanceHidden);
    const foreground = isDark ? colors.dark.foreground : colors.secondary;
    const surface = isDark ? colors.dark.card : colors.card;
    const currentMonthYear = new Date()
      .toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
      .toUpperCase();

    const handleToggleEye = useCallback(() => {
      void Haptics.selectionAsync().catch(() => undefined);
      toggleBalanceHidden();
    }, [toggleBalanceHidden]);

    const showError = (isError || !data) && !isDashboardLoading;

    const safeData: DashboardResponse = data || {
      month: new Date().getMonth() + 1,
      year: new Date().getFullYear(),
      total_income: 0,
      total_expense: 0,
      total_investment: 0,
      settlement_paid: 0,
      settlement_received: 0,
      settlement_difference: 0,
      net_balance: 0,
    };
    const settlementDiff =
      safeData.settlement_difference !== undefined
        ? safeData.settlement_difference
        : (safeData.settlement_received || 0) - (safeData.settlement_paid || 0);

    const netBalance =
      safeData.net_balance !== undefined
        ? safeData.net_balance
        : safeData.total_income -
          safeData.total_expense -
          safeData.total_investment +
          settlementDiff;

    const metrics = [
      {
        type: 'income' as const,
        label: 'Income',
        amount: safeData.total_income,
        color: colors.finance.income,
        amountClassName: 'text-foreground',
        sign: false,
      },
      {
        type: 'expense' as const,
        label: 'Expense',
        amount: safeData.total_expense,
        color: colors.finance.expense,
        amountClassName: 'text-foreground',
        sign: false,
      },
      {
        type: 'investment' as const,
        label: 'Investment',
        amount: safeData.total_investment,
        color: colors.finance.investment,
        amountClassName: 'text-foreground',
        sign: false,
      },
    ];
    return (
      <AppContainer className="mb-4 px-2">
        <View className="border-border/50 bg-card relative overflow-hidden rounded-md border">
          <LinearGradient
            colors={
              isDark
                ? [colors.secondary, colors.dark.card, colors.secondary]
                : [`${colors.primary}24`, colors.card, `${colors.success}28`]
            }
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.card}>
            <View
              pointerEvents="none"
              style={StyleSheet.absoluteFill}
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants">
              <Svg
                width="100%"
                height="100%"
                viewBox="0 0 360 185"
                preserveAspectRatio="xMidYMax slice">
                <Defs>
                  <SvgGradient id="summaryLeaf" x1="0" y1="0" x2="1" y2="1">
                    <Stop
                      offset="0"
                      stopColor={colors.success}
                      stopOpacity={isDark ? 0.22 : 0.32}
                    />
                    <Stop offset="1" stopColor={colors.primary} stopOpacity="0.03" />
                  </SvgGradient>
                </Defs>
                <Path
                  d="M150 185 C230 147 332 127 360 93 L360 185 Z"
                  fill={colors.success}
                  opacity={0.09}
                />
                <Path
                  d="M120 162 C128 90 179 52 228 54 C212 112 180 148 120 162 Z"
                  fill="url(#summaryLeaf)"
                />
                <Path
                  d="M120 162 Q160 108 207 73"
                  stroke={surface}
                  strokeWidth="1"
                  opacity={0.35}
                  fill="none"
                />
                <Path
                  d="M316 193 C300 153 313 138 341 124 C345 157 334 178 316 193 Z"
                  fill="url(#summaryLeaf)"
                />
                <Path
                  d="M302 197 C276 181 278 161 282 148 C306 163 315 181 302 197 Z"
                  fill={colors.primary}
                  opacity={0.28}
                />
                <Path
                  d="M324 185 C324 152 337 139 344 133"
                  stroke={surface}
                  strokeWidth="1"
                  opacity={0.5}
                  fill="none"
                />
              </Svg>
            </View>

            {showError ? (
              <EmptyState
                type="error"
                title="Unable to load balance"
                description={errorMessage || 'Please check your connection and try again.'}
                actionLabel="Try Again"
                onAction={onRetry}
                className="border-0 bg-transparent dark:bg-transparent"
              />
            ) : (
              <>
                <View className="flex-row items-end justify-between gap-x-2">
                  <View className="min-w-0 flex-row items-center gap-x-1">
                    <Text size="l1" variant="muted">
                      Net balance
                    </Text>
                    <Pressable
                      onPress={handleToggleEye}
                      hitSlop={8}
                      accessibilityRole="button"
                      accessibilityLabel={isBalanceHidden ? 'Show balance' : 'Hide balance'}
                      className="overflow-hidden rounded-full p-0.5 active:opacity-70">
                      <Ionicons
                        name={isBalanceHidden ? 'eye-off-outline' : 'eye-outline'}
                        size={17}
                        color={foreground}
                      />
                    </Pressable>
                  </View>
                  <Pressable
                    onPress={onPressReports}
                    disabled={!onPressReports}
                    accessibilityRole="button"
                    accessibilityLabel={`View reports for ${currentMonthYear}`}
                    className="bg-primary/5 min-w-0 shrink flex-row items-center gap-x-1.5 overflow-hidden rounded-full py-1 pr-1 pl-2 active:opacity-70">
                    <View className="bg-primary h-2 w-2 rounded-full" />
                    <Text size="l2" numberOfLines={1} className="shrink font-bold">
                      {currentMonthYear}
                    </Text>
                    <View className="h-5 w-5 items-center justify-center rounded-full">
                      <Ionicons name="stats-chart" size={13} color={foreground} />
                    </View>
                  </Pressable>
                </View>

                <View className="flex-row items-start justify-between gap-x-3">
                  <View
                    className="relative min-w-0 flex-1"
                    accessibilityElementsHidden={isDashboardLoading}
                    importantForAccessibility={isDashboardLoading ? 'no-hide-descendants' : 'auto'}>
                    <Text
                      size="h4"
                      numberOfLines={1}
                      className={cn(
                        'font-extrabold tracking-tight',
                        isDashboardLoading && 'opacity-0'
                      )}>
                      {isDashboardLoading
                        ? '₹00,000'
                        : isBalanceHidden
                          ? '₹ ••••••'
                          : formatNumber(netBalance, { currency: '₹', decimals: 0 })}
                    </Text>
                    {isDashboardLoading && (
                      <View pointerEvents="none" className="absolute inset-0">
                        <Skeleton className="h-full w-36 max-w-full rounded-lg" />
                      </View>
                    )}
                  </View>
                  <Pressable
                    onPress={onPressReports}
                    disabled={!onPressReports}
                    hitSlop={8}
                    accessibilityRole="button"
                    accessibilityLabel="View monthly reports"
                    className="shrink-0 flex-row items-center gap-x-2 overflow-hidden rounded-lg p-1 active:opacity-70">
                    <View className="h-9 shrink-0 flex-row items-end gap-x-1">
                      {[8, 16, 22, 30].map((height, index) => (
                        <View
                          key={height}
                          style={{ height, width: 6, flexShrink: 0, opacity: 0.2 + index * 0.1 }}
                          className="bg-success rounded-full"
                        />
                      ))}
                    </View>
                    <Ionicons
                      name="chevron-forward"
                      size={16}
                      color={foreground}
                      style={{ opacity: 0.5 }}
                    />
                  </Pressable>
                </View>

                <View className="border-border/20 bg-card/40 relative mt-2.5 overflow-hidden rounded-md border py-3 px-1">
                  <View className="flex-row items-center justify-around">
                    {metrics.map((metric, index) => (
                      <React.Fragment key={metric.label}>
                        {index > 0 && (
                          <View className="h-9 w-[1px] bg-border/40 self-center" />
                        )}
                        <View className="flex-1 items-center justify-center">
                          <SummaryStatItem
                            type={metric.type}
                            label={metric.label}
                            amount={metric.amount}
                            orientation="vertical"
                            showSign={metric.sign}
                            amountClassName={metric.amountClassName}
                            labelSize="l2"
                            amountSize="p1"
                            iconSize={26}
                            iconShape="circle"
                            iconBackgroundColor={
                              metric.type === 'expense'
                                ? `${metric.color}${isDark ? '25' : '15'}`
                                : `${metric.color}${isDark ? '25' : '15'}`
                            }
                            iconColor={metric.color}
                            themeVariant="default"
                            isLoading={isDashboardLoading}
                            isHidden={isBalanceHidden}
                            onPress={onPressReports}
                          />
                        </View>
                      </React.Fragment>
                    ))}
                  </View>
                </View>
              </>
            )}
          </LinearGradient>
        </View>
      </AppContainer>
    );
  }
);

const styles = StyleSheet.create({
  card: { padding: 12, position: 'relative' },
});

SummaryCard.displayName = 'SummaryCard';
