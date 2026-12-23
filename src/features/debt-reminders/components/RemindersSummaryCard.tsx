import React, { memo } from 'react';
import { View, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Defs, LinearGradient as SvgGradient, Path, Stop } from 'react-native-svg';
import { Ionicons } from '@expo/vector-icons';

import { Text } from '@/components/ui/atoms/Text';
import { AppPressable } from '@/components/ui/atoms/AppPressable';
import { StatusPill } from '@/components/ui/atoms/StatusPill';
import { formatCurrency } from '@/utils/currency';
import { useTheme } from '@/core/hooks/useTheme';
import { cn } from '@/utils/cn';
import { ReminderDirection } from '../types/debtReminder.types';

interface RemindersSummaryCardProps {
  totalToPay: number;
  totalToReceive: number;
  netBalance?: number;
  overdueCount?: number;
  upcomingCount?: number;
  direction: ReminderDirection;
  onToggleDirection: (target: Exclude<ReminderDirection, 'ALL'>) => void;
  contextLabel?: string;
  isBalanceHidden?: boolean;
  isLoading?: boolean;
}

/**
 * Hero summary card styled after BahiPen's ReportSummaryCard & GroupSummaryCard:
 * - Subtle LinearGradient + ambient SVG botanical leaf artwork
 * - Net Reminder Balance hero metric with overdue/upcoming StatusPills
 * - Interactive 2-column You Pay / You Get grid that filters on tap
 */
export const RemindersSummaryCard = memo<RemindersSummaryCardProps>(
  ({
    totalToPay,
    totalToReceive,
    netBalance: serverNetBalance,
    overdueCount = 0,
    upcomingCount = 0,
    direction,
    onToggleDirection,
    contextLabel = 'Groups & Friends',
    isBalanceHidden = false,
    isLoading = false,
  }) => {
    const { colors, isDark } = useTheme();

    const safePay = Number(totalToPay) || 0;
    const safeGet = Number(totalToReceive) || 0;
    const netBalance =
      serverNetBalance !== undefined ? Number(serverNetBalance) || 0 : safeGet - safePay;

    const surface = isDark ? colors.dark.card : colors.card;

    const formatMoney = (val: number) => (isBalanceHidden ? '₹ ••••••' : formatCurrency(val));

    const netFormatted = isBalanceHidden
      ? '₹ ••••••'
      : netBalance > 0
        ? `+${formatCurrency(netBalance)}`
        : netBalance < 0
          ? `-${formatCurrency(Math.abs(netBalance))}`
          : formatCurrency(0);

    const netColorClass =
      netBalance > 0 ? 'text-income' : netBalance < 0 ? 'text-expense' : 'text-foreground';

    const isPayActive = direction === 'TO_PAY';
    const isGetActive = direction === 'TO_RECEIVE';

    return (
      <View className="border-border/50 bg-card overflow-hidden rounded-xl border">
        <LinearGradient
          colors={
            isDark
              ? [colors.secondary, colors.dark.card, colors.secondary]
              : [`${colors.primary}0D`, colors.card, `${colors.success}10`]
          }
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.card}>
          {/* Ambient SVG Leaf artwork mirroring ReportSummaryCard & Home SummaryCard */}
          <View
            pointerEvents="none"
            style={StyleSheet.absoluteFill}
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants">
            <Svg
              width="100%"
              height="100%"
              viewBox="0 0 360 220"
              preserveAspectRatio="xMidYMid slice">
              <Defs>
                <SvgGradient id="remindersLeaf" x1="0" y1="0" x2="1" y2="1">
                  <Stop offset="0" stopColor={colors.success} stopOpacity={isDark ? 0.12 : 0.18} />
                  <Stop offset="1" stopColor={colors.primary} stopOpacity="0.02" />
                </SvgGradient>
              </Defs>
              <Path
                d="M150 220 C230 182 332 162 360 128 L360 220 Z"
                fill={colors.success}
                opacity={0.04}
              />
              <Path
                d="M126 150 C134 84 185 46 234 48 C218 106 186 142 126 150 Z"
                fill="url(#remindersLeaf)"
              />
              <Path
                d="M126 150 Q166 98 213 66"
                stroke={surface}
                strokeWidth="1"
                opacity={0.25}
                fill="none"
              />
              <Path
                d="M326 226 C310 186 323 171 351 157 C355 190 344 211 326 226 Z"
                fill="url(#remindersLeaf)"
              />
              <Path
                d="M334 218 C334 185 347 172 354 166"
                stroke={surface}
                strokeWidth="1"
                opacity={0.3}
                fill="none"
              />
            </Svg>
          </View>

          {/* Top Header: Label + Context Badge */}
          <View className="mb-1 flex-row items-center justify-between gap-x-2">
            <Text
              size="l2"
              variant="muted"
              className="text-[11px] font-bold tracking-wider uppercase">
              Net Reminder Balance
            </Text>

            <View className="border-primary/20 bg-primary/10 max-w-44 flex-row items-center rounded-full border px-2.5 py-0.5">
              <View className="bg-primary mr-1.5 h-1.5 w-1.5 rounded-full" />
              <Text
                variant="primary"
                size="l2"
                numberOfLines={1}
                className="text-[11px] font-extrabold">
                {contextLabel}
              </Text>
            </View>
          </View>

          {/* Main Net Balance & Status Summary Pills */}
          <View className="flex-row flex-wrap items-center justify-between gap-2">
            {isLoading ? (
              <View className="bg-muted mt-1 h-7 w-32 animate-pulse rounded-md" />
            ) : (
              <Text className={cn('text-2xl font-black tracking-tight', netColorClass)}>
                {netFormatted}
              </Text>
            )}

            {!isLoading && (overdueCount > 0 || upcomingCount > 0) && (
              <View className="flex-row items-center gap-x-1.5">
                {overdueCount > 0 && (
                  <StatusPill
                    size="xs"
                    tone="expense"
                    icon="alert-circle-outline"
                    label={`${overdueCount} overdue`}
                  />
                )}
                {upcomingCount > 0 && (
                  <StatusPill size="xs" tone="loan" dot label={`${upcomingCount} upcoming`} />
                )}
              </View>
            )}
          </View>

          {/* Inner Glass Card Grid matching ReportSummaryCard (Interactive You Pay / You Get) */}
          <View className="border-border/35 bg-card/70 mt-3 overflow-hidden rounded-xl border p-1.5">
            <View className="flex-row items-stretch">
              <AppPressable
                onPress={() => onToggleDirection('TO_PAY')}
                haptic="selection"
                className={cn(
                  'mr-1 flex-1 overflow-hidden rounded-lg px-2.5 py-2',
                  isPayActive
                    ? 'bg-expense-soft border-expense/40 border'
                    : 'border border-transparent'
                )}>
                <View className="flex-row items-center justify-between">
                  <View className="flex-row items-center">
                    <View className="bg-expense mr-1.5 h-1.5 w-1.5 rounded-full" />
                    <Text variant="muted" size="l2" className="text-[11px] font-semibold">
                      You Pay
                    </Text>
                  </View>
                  {isPayActive && (
                    <Ionicons name="checkmark-circle" size={14} color={colors.finance.expense} />
                  )}
                </View>
                {isLoading ? (
                  <View className="bg-muted mt-1 h-5 w-16 animate-pulse rounded-md" />
                ) : (
                  <Text className="text-expense mt-0.5 text-sm font-extrabold">
                    {formatMoney(safePay)}
                  </Text>
                )}
              </AppPressable>

              <View className="bg-border/40 my-1.5 w-px" />

              <AppPressable
                onPress={() => onToggleDirection('TO_RECEIVE')}
                haptic="selection"
                className={cn(
                  'ml-1 flex-1 overflow-hidden rounded-lg px-2.5 py-2',
                  isGetActive
                    ? 'bg-income-soft border-income/40 border'
                    : 'border border-transparent'
                )}>
                <View className="flex-row items-center justify-between">
                  <View className="flex-row items-center">
                    <View className="bg-income mr-1.5 h-1.5 w-1.5 rounded-full" />
                    <Text variant="muted" size="l2" className="text-[11px] font-semibold">
                      You Get
                    </Text>
                  </View>
                  {isGetActive && (
                    <Ionicons name="checkmark-circle" size={14} color={colors.finance.income} />
                  )}
                </View>
                {isLoading ? (
                  <View className="bg-muted mt-1 h-5 w-16 animate-pulse rounded-md" />
                ) : (
                  <Text className="text-income mt-0.5 text-sm font-extrabold">
                    {formatMoney(safeGet)}
                  </Text>
                )}
              </AppPressable>
            </View>
          </View>
        </LinearGradient>
      </View>
    );
  }
);

RemindersSummaryCard.displayName = 'RemindersSummaryCard';

const styles = StyleSheet.create({
  card: {
    padding: 14,
    position: 'relative',
  },
});
