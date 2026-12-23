import React, { memo, useMemo } from 'react';
import { View, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { Text } from '@/components/ui/atoms/Text';
import { Avatar } from '@/components/ui/atoms/Avatar';
import { formatCurrency } from '@/utils/currency';
import { useTheme } from '@/core/hooks/useTheme';
import { cn } from '@/utils/cn';
import { format, parseISO } from 'date-fns';
import { FriendSettlementBreakdownItem } from '@/features/reports/types';

export interface FriendSettlementCardProps {
  /** Optional full data item from reports or breakdown API */
  item?: FriendSettlementBreakdownItem;
  /** Direct fields for multi-use across ledgers, group reports, or friend summaries */
  friendId?: string;
  friendName?: string;
  avatarUrl?: string | null;
  totalReceived?: number;
  totalPaid?: number;
  netBalance?: number;
  settlementCount?: number;
  lastSettlementDate?: string | null;
  directionLabel?: string;
  showBreakdownPills?: boolean;
  onPress?: () => void;
  className?: string;
}

/**
 * 🌟 Global Enterprise Friend Settlement Breakdown Card
 *
 * Designed to match BahiPen design tokens:
 * - Card Container: rounded-sm, border border-border, bg-card, p-3, active feedback with Android overflow guard
 * - Top Row: Avatar (initials/photo), Friend Name + Subtitle (date · settlements), Net Amount + Direction
 * - Bottom Row: 2 Styled Micro-Pills:
 *     1. Received Pill (bg-income-soft, text-income, arrow-down-circle)
 *     2. Paid Pill (bg-expense-soft, text-expense, arrow-up-circle)
 * - Multi-Use: Supports both direct `item` (from reports API) or individual props (for generic reuse).
 */
export const FriendSettlementCard = memo(
  ({
    item,
    friendId,
    friendName: propFriendName,
    avatarUrl: propAvatarUrl,
    totalReceived: propTotalReceived,
    totalPaid: propTotalPaid,
    netBalance: propNetBalance,
    settlementCount: propSettlementCount,
    lastSettlementDate: propLastSettlementDate,
    directionLabel: propDirectionLabel,
    showBreakdownPills = true,
    onPress,
    className,
  }: FriendSettlementCardProps) => {
    const { colors } = useTheme();

    const name = propFriendName ?? item?.friend_name ?? 'Friend';
    const avatarUrl = propAvatarUrl ?? item?.avatar?.url ?? item?.avatar?.file_url;
    const totalReceived = propTotalReceived ?? item?.total_received ?? 0;
    const totalPaid = propTotalPaid ?? item?.total_paid ?? 0;
    const netBalance = propNetBalance ?? item?.net_balance ?? (totalReceived - totalPaid);
    const settlementCount = propSettlementCount ?? item?.settlement_count ?? 0;
    const rawDate = propLastSettlementDate ?? item?.last_settlement_date;

    const isReceived = netBalance > 0;
    const isPaid = netBalance < 0;

    const formattedDate = useMemo(() => {
      if (!rawDate) return null;
      try {
        const parsed = typeof rawDate === 'string' ? parseISO(rawDate) : new Date(rawDate);
        if (isNaN(parsed.getTime())) return null;
        return format(parsed, 'dd MMM yyyy');
      } catch {
        return null;
      }
    }, [rawDate]);

    const directionColorClass = isReceived
      ? 'text-income'
      : isPaid
        ? 'text-expense'
        : 'text-foreground';

    const sublabelColorClass = isReceived
      ? 'text-income'
      : isPaid
        ? 'text-expense'
        : 'text-muted-foreground';

    // Direction label: "You will get" / "You paid" / "Settled"
    const resolvedDirectionLabel =
      propDirectionLabel ??
      (isReceived ? 'You will get' : isPaid ? 'You paid' : 'Settled');

    const handleCardPress = () => {
      try {
        void Haptics.selectionAsync();
      } catch {
        // fallback
      }
      onPress?.();
    };

    return (
      <Pressable
        onPress={handleCardPress}
        disabled={!onPress}
        accessibilityRole="button"
        accessibilityLabel={`Friend breakdown for ${name}`}
        style={{ overflow: 'hidden' }}
        className={cn(
          'mb-2.5 border border-border bg-card p-3 rounded-sm',
          onPress && 'active:opacity-75 active:scale-[0.99]',
          className
        )}>
        {/* Top Row: User Avatar, Name + Subtitle, Net Amount + Direction */}
        <View className="flex-row items-center gap-x-2.5">
          {/* User Avatar with initials or profile image */}
          <Avatar
            name={name}
            source={avatarUrl || undefined}
            size="md"
            className="shrink-0 rounded-full"
          />

          {/* Middle: Friend Name & Subtitle */}
          <View className="flex-1 shrink min-w-0 pr-1">
            <Text
              size="p2"
              numberOfLines={1}
              className="font-bold text-foreground">
              {name}
            </Text>
            <Text size="l2" variant="muted" numberOfLines={1} className="mt-0.5 font-medium">
              {formattedDate ? `${formattedDate} · ` : ''}
              {settlementCount > 0
                ? `${settlementCount} ${settlementCount === 1 ? 'settlement' : 'settlements'}`
                : 'Settled'}
            </Text>
          </View>

          {/* Right: Net Amount & Direction Subtitle */}
          <View className="items-end shrink-0">
            <Text
              size="p1"
              numberOfLines={1}
              className={cn('font-bold', directionColorClass)}>
              {formatCurrency(Math.abs(netBalance))}
            </Text>
            <Text
              size="l2"
              numberOfLines={1}
              className={cn('font-normal', sublabelColorClass)}>
              {resolvedDirectionLabel}
            </Text>
          </View>
        </View>

        {/* Bottom Two Pills: Received (First, Green) & Paid (Second, Red) */}
        {showBreakdownPills && (
          <View className="mt-2.5 flex-row items-center gap-x-2">
            {/* Received Pill (First - Green) */}
            <View className="flex-1 flex-row items-center justify-between rounded-sm bg-income-soft px-2.5 py-1.5 border border-income/10">
              <View className="flex-row items-center gap-x-1">
                <Ionicons
                  name="arrow-down-circle"
                  size={13}
                  color={colors.finance.income}
                />
                <Text size="l2" className="font-semibold text-income text-[11px]">
                  Received
                </Text>
              </View>
              <Text size="l1" className="font-bold text-income text-xs">
                {formatCurrency(totalReceived)}
              </Text>
            </View>

            {/* Paid Pill (Second - Red) */}
            <View className="flex-1 flex-row items-center justify-between rounded-sm bg-expense-soft px-2.5 py-1.5 border border-expense/10">
              <View className="flex-row items-center gap-x-1">
                <Ionicons
                  name="arrow-up-circle"
                  size={13}
                  color={colors.finance.expense}
                />
                <Text size="l2" className="font-semibold text-expense text-[11px]">
                  Paid
                </Text>
              </View>
              <Text size="l1" className="font-bold text-expense text-xs">
                {formatCurrency(totalPaid)}
              </Text>
            </View>
          </View>
        )}
      </Pressable>
    );
  }
);

FriendSettlementCard.displayName = 'FriendSettlementCard';
