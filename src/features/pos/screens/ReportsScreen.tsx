import React, { useState } from 'react';
import { Pressable, RefreshControl, ScrollView, View } from 'react-native';
import { MoneyText } from '@/components/pos/MoneyText';
import { EmptyState } from '@/components/feedback/EmptyState';
import { LoadingState } from '@/components/feedback/LoadingState';
import { Text } from '@/components/ui/atoms/Text';
import { Header } from '@/components/ui/organisms/Header';
import { AppContainer } from '@/components/ui/templates/AppContainer';
import { ScreenContainer } from '@/components/ui/templates/ScreenContainer';
import { useSafeAreaPadding } from '@/core/hooks/useSafeAreaPadding';
import { useShopStore } from '@/core/store/shop.store';
import { useTheme } from '@/core/hooks/useTheme';
import { useGstSummary, useSalesSummary } from '@/features/pos/api/useBillingApi';
import { cn } from '@/utils/cn';

type ReportPeriod = 'today' | 'week' | 'month';

const PERIODS: Array<{ key: ReportPeriod; label: string }> = [
  { key: 'today', label: 'Today' },
  { key: 'week', label: 'This Week' },
  { key: 'month', label: 'This Month' },
];

export const ReportsScreen: React.FC = () => {
  const { colors, isDark } = useTheme();
  const { tabScrollStyle } = useSafeAreaPadding();
  const canViewProfit = useShopStore((s) => s.hasPermission('can_view_profit'));
  const [period, setPeriod] = useState<ReportPeriod>('week');

  const summaryQuery = useSalesSummary(period);
  const gstQuery = useGstSummary(period);

  const summary = summaryQuery.data;
  const slabs = gstQuery.data?.slabs ?? [];

  return (
    <ScreenContainer>
      <Header title="Reports & Hisab" />

      <ScrollView
        contentContainerStyle={tabScrollStyle}
        refreshControl={
          <RefreshControl
            refreshing={summaryQuery.isRefetching}
            onRefresh={() => {
              void summaryQuery.refetch();
              void gstQuery.refetch();
            }}
            colors={[colors.primary]}
            tintColor={isDark ? colors.white : colors.primary}
          />
        }>
        <AppContainer className="gap-5 pt-2">
          {/* Period Switcher */}
          <View className="flex-row rounded-2xl border border-border bg-muted p-1">
            {PERIODS.map((p) => {
              const active = period === p.key;
              return (
                <Pressable
                  key={p.key}
                  onPress={() => setPeriod(p.key)}
                  className={cn(
                    'min-h-10 flex-1 items-center justify-center rounded-xl active:opacity-80',
                    active && 'bg-card'
                  )}>
                  <Text
                    size="l1"
                    className={cn('font-semibold', active ? 'text-foreground' : 'text-muted-foreground')}>
                    {p.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {summaryQuery.isLoading && !summaryQuery.isRefetching ? (
            <LoadingState />
          ) : summaryQuery.isError ? (
            <EmptyState
              type="error"
              title="Failed to load reports"
              description={summaryQuery.error?.message || 'Retry in a moment.'}
              actionLabel="Retry"
              onAction={() => summaryQuery.refetch()}
            />
          ) : (
            <>
              {/* 2x2 KPI Cards */}
              <View className="flex-row flex-wrap gap-3">
                <View className="w-[47%] flex-grow rounded-2xl border border-border bg-card p-4">
                  <Text size="c1" variant="muted">
                    Total Sales
                  </Text>
                  <MoneyText amount={summary?.net_sales ?? '0.00'} size="s1" className="mt-1 font-bold text-foreground" />
                  <Text size="c1" variant="muted" className="mt-0.5" style={{ fontVariant: ['tabular-nums'] }}>
                    {summary?.bill_count ?? 0} bills
                  </Text>
                </View>

                {canViewProfit && (
                  <View className="w-[47%] flex-grow rounded-2xl border border-border bg-card p-4">
                    <Text size="c1" variant="muted">
                      Gross Profit
                    </Text>
                    <MoneyText
                      amount={summary?.gross_profit ?? '0.00'}
                      size="s1"
                      variant="primary"
                      className="mt-1 font-bold"
                    />
                  </View>
                )}

                <View className="w-[47%] flex-grow rounded-2xl border border-border bg-card p-4">
                  <Text size="c1" variant="muted">
                    Udhar Pending
                  </Text>
                  <MoneyText amount={summary?.udhar_pending ?? '0.00'} size="s1" className="mt-1 font-bold text-warning" />
                </View>

                <View className="w-[47%] flex-grow rounded-2xl border border-border bg-card p-4">
                  <Text size="c1" variant="muted">
                    Waste Loss
                  </Text>
                  <MoneyText amount={summary?.waste_loss ?? '0.00'} size="s1" variant="error" className="mt-1 font-bold" />
                </View>
              </View>

              {/* GST Slab Summary */}
              <View className="rounded-2xl border border-border bg-card p-4">
                <Text size="p2" className="mb-3 font-bold text-foreground">
                  GST Slab Summary
                </Text>
                {slabs.length === 0 ? (
                  <Text size="c1" variant="muted">
                    No taxed invoices in this period.
                  </Text>
                ) : (
                  slabs.map((slab) => (
                    <View
                      key={slab.tax_rate}
                      className="flex-row items-center justify-between border-t border-border/50 py-2.5">
                      <Text size="p2" className="font-semibold text-foreground" style={{ fontVariant: ['tabular-nums'] }}>
                        {slab.tax_rate}% GST
                      </Text>
                      <MoneyText amount={slab.total_tax} size="p2" className="font-bold text-foreground" />
                    </View>
                  ))
                )}
              </View>
            </>
          )}
        </AppContainer>
      </ScrollView>
    </ScreenContainer>
  );
};
