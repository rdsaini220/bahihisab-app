import React, { memo } from 'react';
import { View, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Defs, LinearGradient as SvgGradient, Path, Stop } from 'react-native-svg';
import { Text } from '@/components/ui/atoms/Text';
import { AppPressable } from '@/components/ui/atoms/AppPressable';
import { StatusPill } from '@/components/ui/atoms/StatusPill';
import { ReportStatKey } from '@/features/reports/utils/reportHelpers';
import { formatCurrency } from '@/utils/currency';
import { useTheme } from '@/core/hooks/useTheme';
import { cn } from '@/utils/cn';

interface ReportSummaryCardProps {
  totalExpense: number;
  totalIncome: number;
  totalInvestment: number;
  totalLoan?: number;
  totalPaid?: number;
  totalReceived?: number;
  totalBalance?: number;
  totalInflow?: number;
  totalOutflow?: number;
  primaryMetricLabel?: string;
  primaryMetricValue?: number;
  currentPeriodText: string;
  momExpenseDeltaPct?: number | null;
  momPeriodLabel?: string;
  savingsRatePct?: number | null;
  isLoading?: boolean;
  onStatPress?: (statKey: ReportStatKey, amount: number) => void;
  onPrimaryMetricPress?: () => void;
  onInflowPress?: () => void;
  onOutflowPress?: () => void;
}

const ReportSummaryCard = ({
  totalExpense,
  totalIncome,
  totalInvestment,
  totalLoan = 0,
  totalPaid = 0,
  totalReceived = 0,
  totalBalance,
  totalInflow,
  totalOutflow,
  primaryMetricLabel,
  primaryMetricValue,
  currentPeriodText,
  momExpenseDeltaPct,
  momPeriodLabel,
  savingsRatePct,
  isLoading = false,
  onStatPress,
  onPrimaryMetricPress,
  onInflowPress,
  onOutflowPress,
}: ReportSummaryCardProps) => {
  const { colors, isDark } = useTheme();

  const isBalanceMode = totalBalance !== undefined;
  const effectivePrimaryLabel =
    primaryMetricLabel || (isBalanceMode ? 'Total balance' : 'Total Outflow');
  const effectivePrimaryValue = isBalanceMode
    ? totalBalance
    : (primaryMetricValue ?? totalExpense + totalInvestment);

  // Strict 5 values ordering (3 rows x 2-col grid):
  // Row 1: Total Income | Total Expense
  // Row 2 (center): Total Investment | (empty column)
  // Row 3: Settled Received | Settled Paid
  type StatSlot = {
    key: ReportStatKey;
    label: string;
    value: number;
    dotColor: string;
  } | null;

  const stats: StatSlot[] = [
    {
      key: 'INCOME',
      label: 'Total Income',
      value: Number(totalIncome) || 0,
      dotColor: 'bg-income',
    },
    {
      key: 'EXPENSE',
      label: 'Total Expense',
      value: Number(totalExpense) || 0,
      dotColor: 'bg-expense',
    },
    {
      key: 'INVESTMENT',
      label: 'Total Investment',
      value: Number(totalInvestment) || 0,
      dotColor: 'bg-investment',
    },
    null,
    {
      key: 'SETTLED_RECEIVED',
      label: 'Settled Received',
      value: Number(totalReceived) || 0,
      dotColor: 'bg-income',
    },
    {
      key: 'SETTLED_PAID',
      label: 'Settled Paid',
      value: Number(totalPaid) || 0,
      dotColor: 'bg-expense',
    },
  ];

  const valueColorClass = isBalanceMode
    ? effectivePrimaryValue > 0
      ? 'text-income'
      : effectivePrimaryValue < 0
        ? 'text-expense'
        : 'text-foreground'
    : 'text-foreground';

  const surface = isDark ? colors.dark.card : colors.card;

  return (
    <View className="bg-card border-border/50 mx-0 mb-3 overflow-hidden">
      <LinearGradient
        colors={
          isDark
            ? [colors.secondary, colors.dark.card, colors.secondary]
            : [`${colors.primary}0D`, colors.card, `${colors.success}10`]
        }
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.card}>
        {/* Ambient SVG Leaf artwork mirroring Home SummaryCard in light/subtle colors */}
        <View
          pointerEvents="none"
          style={StyleSheet.absoluteFill}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants">
          <Svg
            width="100%"
            height="100%"
            viewBox="0 0 360 232"
            preserveAspectRatio="xMidYMid slice">
            <Defs>
              <SvgGradient id="reportLeaf" x1="0" y1="0" x2="1" y2="1">
                <Stop offset="0" stopColor={colors.success} stopOpacity={isDark ? 0.12 : 0.18} />
                <Stop offset="1" stopColor={colors.primary} stopOpacity="0.02" />
              </SvgGradient>
            </Defs>
            <Path
              d="M150 232 C230 194 332 174 360 140 L360 232 Z"
              fill={colors.success}
              opacity={0.04}
            />
            <Path
              d="M120 162 C128 90 179 52 228 54 C212 112 180 148 120 162 Z"
              fill="url(#reportLeaf)"
            />
            <Path
              d="M120 162 Q160 108 207 73"
              stroke={surface}
              strokeWidth="1"
              opacity={0.25}
              fill="none"
            />
            <Path
              d="M326 240 C310 200 323 185 351 171 C355 204 344 225 326 240 Z"
              fill="url(#reportLeaf)"
            />
            <Path
              d="M312 244 C286 228 288 208 292 195 C316 210 325 228 312 244 Z"
              fill={colors.primary}
              opacity={0.16}
            />
            <Path
              d="M334 232 C334 199 347 186 354 180"
              stroke={surface}
              strokeWidth="1"
              opacity={0.3}
              fill="none"
            />
          </Svg>
        </View>

        {/* Top Header: Total Balance label + Period pill */}
        <View className="mb-1 flex-row items-center justify-between">
          <Text
            size="l2"
            variant="muted"
            className="text-[11px] font-bold tracking-wider uppercase">
            {effectivePrimaryLabel}
          </Text>

          <View className="bg-primary/10 border-primary/20 flex-row items-center rounded-full border px-2.5 py-0.5">
            <View className="bg-primary mr-1.5 h-1.5 w-1.5 rounded-full" />
            <Text variant="primary" size="l2" className="text-[11px] font-extrabold">
              {currentPeriodText}
            </Text>
          </View>
        </View>

        {/* Main Total Balance Amount */}
        <AppPressable
          disabled={!onPrimaryMetricPress || isLoading}
          onPress={onPrimaryMetricPress}
          haptic="selection"
          className="min-h-8 flex-row items-center justify-between">
          {isLoading ? (
            <View className="bg-muted mt-1 h-7 w-32 animate-pulse rounded-md" />
          ) : (
            <View className="flex-row items-center gap-x-1.5">
              <Text className={cn('text-2xl font-black tracking-tight', valueColorClass)}>
                {formatCurrency(Number(effectivePrimaryValue) || 0)}
              </Text>
              {onPrimaryMetricPress && (
                <Ionicons
                  name="chevron-forward"
                  size={16}
                  color={isDark ? colors.dark.mutedForeground : colors.mutedForeground}
                />
              )}
            </View>
          )}
        </AppPressable>

        {/* Inflow vs Outflow compact chips */}
        {isBalanceMode && totalInflow !== undefined && totalOutflow !== undefined && !isLoading && (
          <View className="mt-2 flex-row items-center gap-x-2">
            <AppPressable
              disabled={!onInflowPress}
              onPress={onInflowPress}
              haptic="selection"
              className="bg-income-soft flex-row items-center rounded-full px-2.5 py-1">
              <Ionicons
                name="arrow-down"
                size={10}
                color={colors.finance.income}
                style={{ marginRight: 3 }}
              />
              <Text className="text-income text-[11px] font-bold">
                Inflow: {formatCurrency(totalInflow)}
              </Text>
            </AppPressable>
            <AppPressable
              disabled={!onOutflowPress}
              onPress={onOutflowPress}
              haptic="selection"
              className="bg-expense-soft flex-row items-center rounded-full px-2.5 py-1">
              <Ionicons
                name="arrow-up"
                size={10}
                color={colors.finance.expense}
                style={{ marginRight: 3 }}
              />
              <Text className="text-expense text-[11px] font-bold">
                Outflow: {formatCurrency(totalOutflow)}
              </Text>
            </AppPressable>
          </View>
        )}

        {/* MoM Spend Delta & Savings/Retention KPI badges */}
        {!isLoading && (momExpenseDeltaPct != null || savingsRatePct != null) && (
          <View className="mt-2 flex-row flex-wrap items-center gap-2">
            {momExpenseDeltaPct != null && (
              <StatusPill
                size="xs"
                tone={momExpenseDeltaPct <= 0 ? 'income' : 'expense'}
                icon={momExpenseDeltaPct <= 0 ? 'trending-down-outline' : 'trending-up-outline'}
                label={`${Math.abs(momExpenseDeltaPct)}% spend ${momExpenseDeltaPct <= 0 ? 'less' : 'more'}${momPeriodLabel ? ` vs ${momPeriodLabel}` : ' MoM'}`}
              />
            )}
            {savingsRatePct != null && (
              <StatusPill
                size="xs"
                tone={savingsRatePct >= 0 ? 'primary' : 'warning'}
                icon="wallet-outline"
                label={
                  savingsRatePct >= 0
                    ? `${savingsRatePct}% net retained`
                    : `${Math.abs(savingsRatePct)}% net deficit`
                }
              />
            )}
          </View>
        )}

        {/* Inner Card Section for Stats Grid (matching Home SummaryCard structure) */}
        <View className="border-border/30 bg-card/60 relative mt-3 overflow-hidden rounded-xl border p-2.5">
          <View className="flex-row flex-wrap">
            {stats.map((stat, idx) => {
              const isSecondColumn = idx % 2 === 1;
              const isSubsequentRow = Math.floor(idx / 2) > 0;
              const cellClassName = cn(
                'w-[50%] py-2',
                !isSecondColumn ? 'border-border/30 border-r pr-3' : 'pl-3',
                isSubsequentRow && 'border-border/20 border-t'
              );

              if (!stat) {
                return <View key={`empty-slot-${idx}`} className={cellClassName} />;
              }

              return (
                <AppPressable
                  key={stat.key}
                  disabled={!onStatPress || isLoading}
                  onPress={onStatPress ? () => onStatPress(stat.key, stat.value) : undefined}
                  haptic="selection"
                  className={cellClassName}>
                  <View className="mb-0.5 flex-row items-center justify-between">
                    <View className="flex-row items-center">
                      <View className={cn('mr-1.5 h-1.5 w-1.5 rounded-full', stat.dotColor)} />
                      <Text variant="muted" size="l2" className="text-[11px] font-semibold">
                        {stat.label}
                      </Text>
                    </View>
                    {onStatPress && !isLoading && (
                      <Ionicons
                        name="chevron-forward"
                        size={12}
                        color={isDark ? colors.dark.mutedForeground : colors.mutedForeground}
                      />
                    )}
                  </View>
                  {isLoading ? (
                    <View className="bg-muted mt-0.5 h-5 w-16 animate-pulse rounded-md" />
                  ) : (
                    <Text className="text-foreground mt-0.5 text-sm font-extrabold">
                      {formatCurrency(stat.value)}
                    </Text>
                  )}
                </AppPressable>
              );
            })}
          </View>
        </View>
      </LinearGradient>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    padding: 14,
    position: 'relative',
  },
});

export default memo(ReportSummaryCard);
