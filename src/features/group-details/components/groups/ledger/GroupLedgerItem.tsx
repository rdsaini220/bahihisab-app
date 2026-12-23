import React, { memo, useState } from 'react';
import { View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppPressable } from '@/components/ui/atoms/AppPressable';
import { Avatar } from '@/components/ui/atoms/Avatar';
import { Text } from '@/components/ui/atoms/Text';
import { GroupMemberLedger, LedgerBreakdownDetail } from '../../../types';
import { useTheme } from '@/core/hooks/useTheme';
import { cn } from '@/utils/cn';
import { formatCurrency } from '@/utils/currency';
import { getLedgerLabel } from '@/core/constants/ledgerConfig';

interface GroupLedgerItemProps {
  ledger: GroupMemberLedger;
  currency: string;
  showDivider?: boolean;
}

export const GroupLedgerItem = memo(
  ({ ledger, currency, showDivider = true }: GroupLedgerItemProps) => {
    const { colors, isDark } = useTheme();
    const mutedHex = isDark ? colors.dark.mutedForeground : colors.mutedForeground;
    const [isExpanded, setIsExpanded] = useState(false);

    const isPositive = ledger.net_balance > 0;
    const isNegative = ledger.net_balance < 0;
    const balanceLabel = getLedgerLabel('SHARED', ledger.net_balance);

    const renderBreakdownRow = (
      title: 'Expense' | 'Income' | 'Investment',
      data: LedgerBreakdownDetail
    ) => {
      if (data.total_paid === 0 && data.total_share === 0) return null;

      const labels =
        title === 'Income'
          ? { paid: 'Received', share: 'Income Share' }
          : title === 'Investment'
            ? { paid: 'Invested', share: 'Investment Share' }
            : { paid: 'Paid', share: 'Share' };

      return (
        <View className="border-border/55 flex-row items-center justify-between border-b py-2.5">
          <Text size="b2" className="text-foreground font-semibold">
            {title}
          </Text>
          <View className="items-end gap-y-0.5">
            <Text size="l2" variant="muted">
              {labels.paid}: {formatCurrency(data.total_paid, currency)}
            </Text>
            <Text size="l2" variant="muted">
              {labels.share}: {formatCurrency(data.total_share, currency)}
            </Text>
          </View>
        </View>
      );
    };

    return (
      <View className={cn('bg-card', showDivider && 'border-border/55 border-b')}>
        <AppPressable
          onPress={() => setIsExpanded((prev) => !prev)}
          scaleFeedback={false}
          accessibilityRole="button"
          accessibilityLabel={`${ledger.name || 'Anonymous'} ledger`}
          className="flex-row items-center justify-between px-4 py-3.5">
          <View className="mr-3 min-w-0 flex-1 flex-row items-center">
            <Avatar
              source={ledger.avatar?.url || undefined}
              name={ledger.name || 'User'}
              size="md"
            />
            <View className="ml-3.5 min-w-0 flex-1">
              <Text size="b1" numberOfLines={1} className="text-foreground font-semibold">
                {ledger.name || 'Anonymous'}
              </Text>
              <Text
                size="l1"
                numberOfLines={1}
                className={cn(
                  'mt-0.5 font-medium',
                  isPositive ? 'text-income' : isNegative ? 'text-expense' : 'text-muted-foreground'
                )}>
                {ledger.net_balance === 0 ? 'Settled' : balanceLabel.text}
              </Text>
            </View>
          </View>

          <View className="shrink-0 flex-row items-center gap-x-2">
            <Text
              size="b1"
              className={cn(
                'font-bold',
                isPositive ? 'text-income' : isNegative ? 'text-expense' : 'text-foreground'
              )}>
              {formatCurrency(Math.abs(ledger.net_balance), currency)}
            </Text>
            <Ionicons
              name={isExpanded ? 'chevron-up' : 'chevron-down'}
              size={16}
              color={mutedHex}
            />
          </View>
        </AppPressable>

        {isExpanded && (
          <View className="bg-muted/45 border-border/55 border-t px-4 py-1">
            {renderBreakdownRow('Expense', ledger.expense)}
            {renderBreakdownRow('Income', ledger.income)}
            {renderBreakdownRow('Investment', ledger.investment)}

            <View className="flex-row items-center justify-between py-2.5">
              <Text size="c1" variant="muted" className="font-bold tracking-wider uppercase">
                Net Balance
              </Text>
              <Text
                size="b2"
                className={cn(
                  'font-bold',
                  isPositive ? 'text-income' : isNegative ? 'text-expense' : 'text-foreground'
                )}>
                {isPositive ? '+' : isNegative ? '-' : ''}
                {formatCurrency(Math.abs(ledger.net_balance), currency)}
              </Text>
            </View>
          </View>
        )}
      </View>
    );
  }
);

GroupLedgerItem.displayName = 'GroupLedgerItem';
