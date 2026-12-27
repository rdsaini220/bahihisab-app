import React, { useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { BarChart } from 'react-native-gifted-charts';
import { MoneyText } from '@/components/pos/MoneyText';
import { EmptyState } from '@/components/feedback/EmptyState';
import { LoadingState } from '@/components/feedback/LoadingState';
import { toast } from '@/components/primitives/toast';
import { Text } from '@/components/ui/atoms/Text';
import { Header } from '@/components/ui/organisms/Header';
import { AppContainer } from '@/components/ui/templates/AppContainer';
import { ScreenContainer } from '@/components/ui/templates/ScreenContainer';
import { AccessDeniedState, PERMISSIONS, useCan } from '@/core/authorization';
import { useSafeAreaPadding } from '@/core/hooks/useSafeAreaPadding';
import { routes } from '@/core/navigation/routes';
import { httpClient } from '@/core/lib/axios';
import { useShopStore } from '@/core/store/shop.store';
import { useTheme } from '@/core/hooks/useTheme';
import { formatCompactINR } from '@/core/utils/dateRange';
import { saveAndShareFile } from '@/core/utils/fileExport';
import {
  useGstSummary,
  useSalesSummary,
  useTopProducts,
  type ReportRange,
} from '@/features/reports/api/useReportsApi';
import { cn } from '@/utils/cn';

const PERIODS: Array<{ key: ReportRange; label: string }> = [
  { key: 'today', label: 'Today' },
  { key: 'week', label: 'This Week' },
  { key: 'month', label: 'This Month' },
];

const WEEK_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export const ReportsScreen: React.FC = () => {
  const router = useRouter();
  const { colors, isDark } = useTheme();
  const { tabScrollStyle } = useSafeAreaPadding();
  const canViewReports = useCan(PERMISSIONS.VIEW_REPORTS);
  const canViewProfit = useShopStore((s) => s.hasPermission('can_view_profit'));
  const [period, setPeriod] = useState<ReportRange>('week');
  const [exporting, setExporting] = useState(false);

  const summaryQuery = useSalesSummary(period, canViewReports);
  const gstQuery = useGstSummary(period, canViewReports);
  const topQuery = useTopProducts(period, canViewReports);

  const summary = summaryQuery.data;
  const slabs = gstQuery.data?.slabs ?? [];
  const topProducts = topQuery.data ?? [];

  const chartData = useMemo(() => {
    const series = summary?.daily_sales ?? [];
    if (series.length > 0) {
      return series.map((point, idx) => ({
        value: Number(point.total) || 0,
        label: point.label,
        frontColor: idx === series.length - 1 ? colors.highlight : colors.primary,
      }));
    }
    return WEEK_LABELS.map((label, idx) => ({
      value: 0,
      label,
      frontColor: idx === WEEK_LABELS.length - 1 ? colors.highlight : colors.primary,
    }));
  }, [colors.highlight, colors.primary, summary?.daily_sales]);

  const handleExportCsv = async () => {
    setExporting(true);
    try {
      const res = await httpClient.get<string>('/reports/export', {
        params: { format: 'csv', range: period },
        responseType: 'text',
      });
      const dateTag = new Date().toISOString().slice(0, 10);
      await saveAndShareFile({
        content: typeof res.data === 'string' ? res.data : JSON.stringify(res.data),
        fileName: `bahihisab-report-${period}-${dateTag}.csv`,
        mimeType: 'text/csv',
        dialogTitle: 'Export BahiHisab Report (CSV)',
      });
      toast.success('Report exported successfully');
    } catch {
      toast.error('Unable to export report right now.');
    } finally {
      setExporting(false);
    }
  };

  if (!canViewReports) {
    return (
      <ScreenContainer>
        <Header title="Reports & Hisab" />
        <AppContainer className="pt-6">
          <AccessDeniedState
            permission={PERMISSIONS.VIEW_REPORTS}
            actionLabel="Wapas Jayein"
            onAction={() => router.back()}
          />
        </AppContainer>
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer>
      <Header
        title="Reports & Hisab"
        rightActions={
          <Pressable
            onPress={handleExportCsv}
            disabled={exporting}
            accessibilityLabel="Export Report CSV"
            className="h-10 w-10 items-center justify-center rounded-full border border-border bg-card active:opacity-70">
            {exporting ? (
              <ActivityIndicator size="small" color={colors.primary} />
            ) : (
              <Ionicons name="download-outline" size={18} color={colors.primary} />
            )}
          </Pressable>
        }
      />

      <ScrollView
        contentContainerStyle={tabScrollStyle}
        refreshControl={
          <RefreshControl
            refreshing={summaryQuery.isRefetching}
            onRefresh={() => {
              void summaryQuery.refetch();
              void gstQuery.refetch();
              void topQuery.refetch();
            }}
            colors={[colors.primary]}
            tintColor={isDark ? colors.white : colors.primary}
          />
        }>
        <AppContainer className="gap-4 pt-4">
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
                    active ? 'bg-secondary' : 'bg-transparent'
                  )}>
                  <Text
                    size="l1"
                    className={cn(
                      active ? 'font-bold text-white' : 'font-semibold text-muted-foreground'
                    )}>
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
                  <MoneyText
                    amount={summary?.net_sales ?? '0.00'}
                    size="s1"
                    className="mt-1 font-bold text-foreground"
                  />
                  <Text
                    size="c1"
                    variant="muted"
                    className="mt-0.5"
                    style={{ fontVariant: ['tabular-nums'] }}>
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
                  <MoneyText
                    amount={summary?.udhar_pending ?? '0.00'}
                    size="s1"
                    className="mt-1 font-bold text-warning-dark"
                  />
                </View>

                <View className="w-[47%] flex-grow rounded-2xl border border-border bg-card p-4">
                  <Text size="c1" variant="muted">
                    Waste Loss
                  </Text>
                  <MoneyText
                    amount={summary?.waste_loss ?? '0.00'}
                    size="s1"
                    variant="error"
                    className="mt-1 font-bold"
                  />
                </View>
              </View>

              {/* Day-by-Day Visual Analytics Hero Link */}
              <Pressable
                onPress={() => router.push(routes.reports.analytics)}
                className="flex-row items-center justify-between rounded-2xl border border-primary/30 bg-emerald-soft px-4 py-3.5 active:opacity-80">
                <View className="flex-row items-center gap-3">
                  <View className="h-10 w-10 items-center justify-center rounded-xl bg-secondary">
                    <Ionicons name="analytics-outline" size={20} color={colors.highlight} />
                  </View>
                  <View>
                    <Text size="p2" className="font-bold text-secondary dark:text-primary">
                      Day-by-Day Analytics
                    </Text>
                    <Text size="c1" variant="muted">
                      Sales vs Purchase • Year / FY / Custom Range
                    </Text>
                  </View>
                </View>
                <Ionicons name="chevron-forward" size={20} color={colors.primary} />
              </Pressable>

              {/* V2 Quick Links: Expenses & Galla + Smart Insights */}
              <View className="flex-row gap-3">
                <Pressable
                  onPress={() => router.push(routes.expenses.hub)}
                  className="flex-1 flex-row items-center gap-2.5 rounded-2xl border border-border bg-card p-3.5 active:opacity-80">
                  <View className="h-9 w-9 items-center justify-center rounded-xl bg-emerald-soft">
                    <Ionicons name="wallet-outline" size={18} color={colors.primary} />
                  </View>
                  <View className="flex-1">
                    <Text size="c1" className="font-bold text-foreground">
                      Expenses & Galla
                    </Text>
                    <Text size="c1" variant="muted">
                      Cash match
                    </Text>
                  </View>
                </Pressable>
                <Pressable
                  onPress={() => router.push(routes.reports.insights)}
                  className="flex-1 flex-row items-center gap-2.5 rounded-2xl border border-border bg-card p-3.5 active:opacity-80">
                  <View className="h-9 w-9 items-center justify-center rounded-xl bg-warning-soft">
                    <Ionicons name="bulb-outline" size={18} color={colors.warningDark} />
                  </View>
                  <View className="flex-1">
                    <Text size="c1" className="font-bold text-foreground">
                      Smart Insights
                    </Text>
                    <Text size="c1" variant="muted">
                      Aging & margins
                    </Text>
                  </View>
                </Pressable>
              </View>

              {/* V2 Full P&L Waterfall Card */}
              {canViewProfit && (
                <View className="rounded-2xl border border-border bg-card p-4">
                  <Text size="p2" className="mb-3 font-bold text-foreground">
                    Profit & Loss Waterfall
                  </Text>
                  <View className="gap-2">
                    <View className="flex-row items-center justify-between">
                      <Text size="c1" variant="muted">
                        Net Sales
                      </Text>
                      <MoneyText
                        amount={summary?.net_sales ?? '0.00'}
                        size="c1"
                        className="font-bold text-foreground"
                      />
                    </View>
                    <View className="flex-row items-center justify-between">
                      <Text size="c1" variant="muted">
                        (−) Cost of Goods (COGS)
                      </Text>
                      <MoneyText
                        amount={summary?.cogs ?? '0.00'}
                        size="c1"
                        className="font-semibold text-error"
                      />
                    </View>
                    <View className="flex-row items-center justify-between border-t border-border/50 pt-1.5">
                      <Text size="c1" className="font-bold text-foreground">
                        Gross Profit
                      </Text>
                      <MoneyText
                        amount={summary?.gross_profit ?? '0.00'}
                        size="c1"
                        className="font-bold text-primary"
                      />
                    </View>
                    <View className="flex-row items-center justify-between">
                      <Text size="c1" variant="muted">
                        (−) Shop Expenses
                      </Text>
                      <MoneyText
                        amount={summary?.total_expenses ?? '0.00'}
                        size="c1"
                        className="font-semibold text-error"
                      />
                    </View>
                    <View className="flex-row items-center justify-between">
                      <Text size="c1" variant="muted">
                        (−) Waste Loss
                      </Text>
                      <MoneyText
                        amount={summary?.waste_loss ?? '0.00'}
                        size="c1"
                        className="font-semibold text-error"
                      />
                    </View>
                    <View className="mt-1 flex-row items-center justify-between rounded-xl bg-emerald-soft px-3 py-2.5">
                      <Text size="p2" className="font-bold text-secondary dark:text-primary">
                        Net Profit / Loss
                      </Text>
                      <MoneyText
                        amount={summary?.net_profit_or_loss ?? summary?.gross_profit ?? '0.00'}
                        size="p1"
                        className={cn(
                          'font-bold',
                          Number(summary?.net_profit_or_loss ?? 0) < 0
                            ? 'text-error'
                            : 'text-secondary dark:text-primary'
                        )}
                      />
                    </View>
                  </View>
                </View>
              )}

              {/* Sales Trend Bar Chart (Emerald bars, Today in #A3E635) */}
              <View className="rounded-2xl border border-border bg-card p-4">
                <View className="mb-3 flex-row items-center justify-between">
                  <Text size="p2" className="font-bold text-foreground">
                    Sales Trend
                  </Text>
                  <View className="rounded-full bg-emerald-soft px-2.5 py-0.5">
                    <Text size="c1" className="font-semibold text-primary">
                      {period === 'today' ? 'Today' : period === 'week' ? '7 Days' : 'Month'}
                    </Text>
                  </View>
                </View>
                <BarChart
                  data={chartData}
                  barWidth={24}
                  spacing={16}
                  roundedTop
                  noOfSections={3}
                  hideRules
                  yAxisThickness={0}
                  yAxisLabelWidth={46}
                  formatYLabel={(lbl) => formatCompactINR(lbl)}
                  xAxisThickness={1}
                  xAxisColor={colors.border}
                  xAxisLabelTextStyle={{
                    color: isDark ? colors.dark.mutedForeground : colors.mutedForeground,
                    fontSize: 11,
                  }}
                  yAxisTextStyle={{
                    color: isDark ? colors.dark.mutedForeground : colors.mutedForeground,
                    fontSize: 10,
                  }}
                  height={140}
                />
              </View>

              {/* Top Products */}
              <View className="rounded-2xl border border-border bg-card p-4">
                <Text size="p2" className="mb-2 font-bold text-foreground">
                  Top Selling Items
                </Text>
                {topProducts.length === 0 ? (
                  <Text size="c1" variant="muted">
                    No sales recorded for this period yet.
                  </Text>
                ) : (
                  topProducts.slice(0, 5).map((item) => (
                    <View
                      key={item.product_id}
                      className="flex-row items-center justify-between border-t border-border/60 py-2.5">
                      <View className="flex-1 pr-3">
                        <Text size="p2" className="font-semibold text-foreground" numberOfLines={1}>
                          {item.name}
                        </Text>
                        <Text size="c1" variant="muted">
                          Sold: {item.qty_sold}
                        </Text>
                      </View>
                      <MoneyText amount={item.revenue} size="p2" className="font-bold text-foreground" />
                    </View>
                  ))
                )}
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
                      className="flex-row items-center justify-between border-t border-border/60 py-2.5">
                      <Text
                        size="p2"
                        className="font-semibold text-foreground"
                        style={{ fontVariant: ['tabular-nums'] }}>
                        {slab.tax_rate}% GST
                      </Text>
                      <MoneyText
                        amount={slab.total_tax}
                        size="p2"
                        className="font-bold text-foreground"
                      />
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
