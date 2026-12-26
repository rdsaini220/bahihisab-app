import React, { memo } from 'react';
import { Pressable, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { MoneyText } from '@/components/pos/MoneyText';
import { Text } from '@/components/ui/atoms/Text';
import { useTheme } from '@/core/hooks/useTheme';
import type { TimelineRow } from '../api/useTimelineAnalytics';
import { cn } from '@/utils/cn';

interface DayBreakdownRowProps {
  row: TimelineRow;
  peakValue: number;
  canViewProfit: boolean;
  granularity: 'day' | 'week' | 'month';
  onPress: (row: TimelineRow) => void;
}

/**
 * Clean, calm ledger row for Day / Week / Month analytics.
 * Left tile shows crisp Day + Month (no cramped weekday).
 * Extra chips (Pur / Ret / Exp / Waste) appear ONLY when non-zero.
 */
export const DayBreakdownRow = memo<DayBreakdownRowProps>(
  ({ row, peakValue, canViewProfit, granularity, onPress }) => {
    const { colors } = useTheme();
    const saleNum = Math.max(0, Number(row.net_sales) || 0);
    const hasPurchase = row.purchase_count > 0 || Number(row.purchase_total) > 0;
    const hasReturn = Number(row.returns_total) > 0;
    const hasExpense = Number(row.expense_total) > 0;
    const hasWaste = Number(row.waste_loss) > 0;
    const hasExtras = hasPurchase || hasReturn || hasExpense || hasWaste;

    const denom = Math.max(1, peakValue);
    const salePct =
      saleNum > 0 ? Math.max(4, Math.min(100, Math.round((saleNum / denom) * 100))) : 0;
    const profitNum = Number(row.net_profit ?? 0);

    // Classic two-line calendar tile: Day number big + Month below (no weekday clutter)
    const parts = row.label.split(' ');
    const tileTop =
      granularity === 'day'
        ? parts[0] ?? row.label
        : granularity === 'month'
          ? (parts[0] ?? row.label).toUpperCase()
          : row.sub_label;
    const tileBottom =
      granularity === 'day'
        ? (parts[1] ?? '').toUpperCase()
        : granularity === 'month'
          ? row.sub_label
          : '';

    return (
      <Pressable
        onPress={() => onPress(row)}
        className="mx-4 mb-2.5 rounded-2xl border border-border/70 bg-card px-3.5 py-3 active:opacity-80">
        <View className="flex-row items-center">
          {/* Crisp Square Date Tile (Day / Month) */}
          <View className="mr-3.5 h-12 w-12 items-center justify-center rounded-xl border border-primary/20 bg-emerald-soft">
            <Text
              size={granularity === 'day' ? 'p1' : 'c1'}
              className="font-extrabold leading-tight text-secondary dark:text-primary"
              style={{ fontVariant: ['tabular-nums'] }}>
              {tileTop}
            </Text>
            {tileBottom ? (
              <Text
                size="c1"
                className="text-[10px] font-bold tracking-wider text-primary"
                style={{ fontVariant: ['tabular-nums'], lineHeight: 12 }}>
                {tileBottom}
              </Text>
            ) : null}
          </View>

          {/* Left summary + single subtle sales bar */}
          <View className="min-w-0 flex-1 pr-3">
            <Text size="p2" className="font-semibold text-foreground" numberOfLines={1}>
              {granularity === 'week'
                ? row.label
                : `${row.bill_count} ${row.bill_count === 1 ? 'bill' : 'bills'}`}
            </Text>
            {granularity === 'week' && (
              <Text size="c1" variant="muted" className="text-[11px]">
                {row.bill_count} {row.bill_count === 1 ? 'bill' : 'bills'}
              </Text>
            )}
            <View className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-muted">
              {salePct > 0 && (
                <View
                  className="h-full rounded-full"
                  style={{ width: `${salePct}%`, backgroundColor: colors.primary }}
                />
              )}
            </View>
          </View>

          {/* Right amount + compact profit/loss delta */}
          <View className="items-end">
            <MoneyText amount={row.net_sales} size="p2" className="font-bold text-foreground" />
            {canViewProfit && row.net_profit != null ? (
              <Text
                size="c1"
                className={cn(
                  'mt-0.5 font-semibold',
                  profitNum < 0 ? 'text-error' : 'text-primary'
                )}>
                {profitNum < 0 ? '−' : '+'}
                <MoneyText
                  amount={Math.abs(profitNum)}
                  size="c1"
                  className={cn('font-semibold', profitNum < 0 ? 'text-error' : 'text-primary')}
                />
              </Text>
            ) : null}
          </View>

          <Ionicons
            name="chevron-forward"
            size={16}
            color={colors.mutedForeground}
            style={{ marginLeft: 8 }}
          />
        </View>

        {/* Optional compact chips — shown ONLY when non-zero */}
        {hasExtras && (
          <View className="mt-2.5 flex-row flex-wrap gap-1.5 border-t border-border/40 pt-2">
            {hasPurchase && (
              <View className="rounded-full bg-warning-soft px-2.5 py-0.5">
                <Text size="c1" className="font-semibold text-warning-dark">
                  Pur ({row.purchase_count}):{' '}
                  <MoneyText
                    amount={row.purchase_total}
                    size="c1"
                    className="font-bold text-warning-dark"
                  />
                </Text>
              </View>
            )}
            {hasReturn && (
              <View className="rounded-full bg-error-soft px-2.5 py-0.5">
                <Text size="c1" className="font-semibold text-error-dark">
                  Ret:{' '}
                  <MoneyText
                    amount={row.returns_total}
                    size="c1"
                    className="font-bold text-error-dark"
                  />
                </Text>
              </View>
            )}
            {hasExpense && (
              <View className="rounded-full bg-muted px-2.5 py-0.5">
                <Text size="c1" variant="muted" className="font-semibold">
                  Exp:{' '}
                  <MoneyText
                    amount={row.expense_total}
                    size="c1"
                    variant="muted"
                    className="font-bold"
                  />
                </Text>
              </View>
            )}
            {hasWaste && (
              <View className="rounded-full bg-error-soft px-2.5 py-0.5">
                <Text size="c1" className="font-semibold text-error-dark">
                  Waste:{' '}
                  <MoneyText
                    amount={row.waste_loss}
                    size="c1"
                    className="font-bold text-error-dark"
                  />
                </Text>
              </View>
            )}
          </View>
        )}
      </Pressable>
    );
  }
);

DayBreakdownRow.displayName = 'DayBreakdownRow';
