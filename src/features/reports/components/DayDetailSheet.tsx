import React from 'react';
import { Pressable, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { MoneyText } from '@/components/pos/MoneyText';
import { Button } from '@/components/ui/atoms/Button';
import { Text } from '@/components/ui/atoms/Text';
import { KeyboardSheet } from '@/components/ui/modals/KeyboardSheet';
import { useTheme } from '@/core/hooks/useTheme';
import type { TimelineRow } from '../api/useTimelineAnalytics';
import { cn } from '@/utils/cn';

interface DayDetailSheetProps {
  row: TimelineRow | null;
  granularity: 'day' | 'week' | 'month';
  canViewProfit: boolean;
  onClose: () => void;
  onViewSaleBills: (dateFrom: string, dateTo: string) => void;
  onViewPurchaseBills: (dateFrom: string, dateTo: string) => void;
  onDrillToDays?: (dateFrom: string, dateTo: string) => void;
}

const Line: React.FC<{ label: string; amount: string; colorClass?: string; bold?: boolean }> = ({
  label,
  amount,
  colorClass = 'text-foreground',
  bold = false,
}) => (
  <View className="flex-row items-center justify-between py-1.5">
    <Text size="c1" variant={bold ? 'default' : 'muted'} className={bold ? 'font-bold' : ''}>
      {label}
    </Text>
    <MoneyText
      amount={amount}
      size={bold ? 'p2' : 'c1'}
      className={cn(bold ? 'font-bold' : 'font-semibold', colorClass)}
    />
  </View>
);

export const DayDetailSheet: React.FC<DayDetailSheetProps> = ({
  row,
  granularity,
  canViewProfit,
  onClose,
  onViewSaleBills,
  onViewPurchaseBills,
  onDrillToDays,
}) => {
  const { colors, isDark } = useTheme();
  const fg = isDark ? colors.dark.foreground : colors.foreground;

  if (!row) return null;
  const profitNum = Number(row.net_profit ?? 0);

  return (
    <KeyboardSheet
      visible={Boolean(row)}
      onClose={onClose}
      header={
        <View className="mb-3 flex-row items-center justify-between border-b border-border/60 pb-3">
          <View className="flex-1 pr-2">
            <Text size="s2" className="font-bold text-foreground">
              {row.label}
            </Text>
            <Text size="c1" variant="muted" className="mt-0.5">
              {row.bill_count} sale bills • {row.purchase_count} purchases
            </Text>
          </View>
          <Pressable
            onPress={onClose}
            hitSlop={8}
            className="h-9 w-9 items-center justify-center rounded-full bg-muted active:opacity-70">
            <Ionicons name="close" size={18} color={fg} />
          </Pressable>
        </View>
      }>
      <View className="gap-3 pb-1">
        {/* Sales Card */}
        <View className="rounded-2xl border border-border bg-background p-3.5">
          <Text size="c1" className="mb-1 font-bold uppercase tracking-wider text-primary">
            Sales Breakdown
          </Text>
          <Line label="Gross Sales" amount={row.gross_sales} />
          <Line label="(−) Discount" amount={row.discount_total} colorClass="text-error" />
          <Line label="(−) Sales Returns" amount={row.returns_total} colorClass="text-error" />
          <Line label="GST Collected" amount={row.tax_total} />
          <View className="my-1 border-t border-border/60" />
          <Line label="Net Sales" amount={row.net_sales} colorClass="text-primary" bold />
          <View className="mt-2 flex-row flex-wrap gap-x-2.5 gap-y-1">
            <Text size="c1" variant="muted">
              Cash:{' '}
              <MoneyText
                amount={row.cash_total}
                size="c1"
                className="font-semibold text-foreground"
              />
            </Text>
            <Text size="c1" variant="muted">
              UPI:{' '}
              <MoneyText
                amount={row.upi_total}
                size="c1"
                className="font-semibold text-foreground"
              />
            </Text>
            <Text size="c1" variant="muted">
              Udhar:{' '}
              <MoneyText
                amount={row.udhar_total}
                size="c1"
                className="font-semibold text-foreground"
              />
            </Text>
            {Number(row.mixed_total) > 0 && (
              <Text size="c1" variant="muted">
                Mixed:{' '}
                <MoneyText
                  amount={row.mixed_total}
                  size="c1"
                  className="font-semibold text-foreground"
                />
              </Text>
            )}
          </View>
        </View>

        {/* Purchases & Outflows Card */}
        <View className="rounded-2xl border border-border bg-background p-3.5">
          <Text size="c1" className="mb-1 font-bold uppercase tracking-wider text-warning-dark">
            Purchases & Outflows
          </Text>
          <Line label="Purchases Total" amount={row.purchase_total} bold />
          <Line label="  Paid" amount={row.purchase_paid} colorClass="text-primary" />
          <Line label="  Due / Credit" amount={row.purchase_due} colorClass="text-warning-dark" />
          <Line label="Purchase Returns" amount={row.purchase_returns_total} />
          <Line label="Shop Expenses" amount={row.expense_total} colorClass="text-error" />
          <Line label="Waste Loss" amount={row.waste_loss} colorClass="text-error" />
        </View>

        {/* Profit / Cashflow */}
        <View className="rounded-2xl bg-emerald-soft p-3.5">
          {canViewProfit && row.net_profit != null && (
            <>
              <Line label="COGS" amount={row.cogs ?? '0.00'} colorClass="text-error" />
              <Line
                label="Gross Profit"
                amount={row.gross_profit ?? '0.00'}
                colorClass="text-primary"
                bold
              />
              <Line
                label="Net Profit / Loss"
                amount={row.net_profit}
                colorClass={profitNum < 0 ? 'text-error' : 'text-secondary dark:text-primary'}
                bold
              />
            </>
          )}
          <Line label="Net Cashflow (Sale − Pur − Exp)" amount={row.net_cashflow} bold />
        </View>

        {/* Deep-Link Drill-Down Actions */}
        <View className="mt-1 gap-2.5">
          {granularity !== 'day' && onDrillToDays && (
            <Button
              label="View Day-by-Day Breakdown"
              variant="outline"
              onPress={() => {
                onClose();
                onDrillToDays(row.date_from, row.date_to);
              }}
            />
          )}
          <View className="flex-row gap-2.5">
            <Button
              label={`Sale Bills (${row.bill_count})`}
              onPress={() => {
                onClose();
                onViewSaleBills(row.date_from, row.date_to);
              }}
              className="flex-1"
            />
            <Button
              label={`Purchases (${row.purchase_count})`}
              variant="outline"
              onPress={() => {
                onClose();
                onViewPurchaseBills(row.date_from, row.date_to);
              }}
              className="flex-1"
            />
          </View>
        </View>
      </View>
    </KeyboardSheet>
  );
};
