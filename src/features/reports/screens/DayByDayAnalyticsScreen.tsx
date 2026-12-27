import React, { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, View } from 'react-native';
import { useRouter } from 'expo-router';
import { FlashList, type FlashListProps } from '@shopify/flash-list';
import { Ionicons } from '@expo/vector-icons';
import {
  DateRangeFilterChips,
  resolveDateRange,
  type CustomDateRange,
  type DateRangePreset,
} from '@/components/pos/DateRangeFilterChips';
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
import { useTheme } from '@/core/hooks/useTheme';
import { httpClient } from '@/core/lib/axios';
import { routes } from '@/core/navigation/routes';
import { useShopStore } from '@/core/store/shop.store';
import { formatDateRangeLabel } from '@/core/utils/dateRange';
import { saveAndShareFile } from '@/core/utils/fileExport';
import {
  mapPresetToApiRange,
  useTimelineAnalytics,
  type TimelineChartPoint,
  type TimelineGranularity,
  type TimelineRow,
  type TimelineSort,
} from '../api/useTimelineAnalytics';
import { AnalyticsBarChart, type ChartMetricMode } from '../components/AnalyticsBarChart';
import { DayBreakdownRow } from '../components/DayBreakdownRow';
import { DayDetailSheet } from '../components/DayDetailSheet';
import { cn } from '@/utils/cn';

const SafeFlashList = FlashList as unknown as React.ComponentType<FlashListProps<TimelineRow>>;

const GRANULARITY_OPTIONS: Array<{ key: TimelineGranularity; label: string }> = [
  { key: 'day', label: 'Day' },
  { key: 'week', label: 'Week' },
  { key: 'month', label: 'Month' },
];

const SORT_OPTIONS: Array<{ key: TimelineSort; label: string }> = [
  { key: 'date_desc', label: 'Newest' },
  { key: 'date_asc', label: 'Oldest' },
  { key: 'sales_desc', label: 'Top Sale' },
  { key: 'purchase_desc', label: 'Top Purchase' },
];

export const DayByDayAnalyticsScreen: React.FC = () => {
  const router = useRouter();
  const { colors, isDark } = useTheme();
  const { normalScrollStyle } = useSafeAreaPadding();
  const canViewReports = useCan(PERMISSIONS.VIEW_REPORTS);
  const canViewProfit = useShopStore((s) => s.hasPermission('can_view_profit'));

  const [preset, setPreset] = useState<DateRangePreset>('30d');
  const [customRange, setCustomRange] = useState<CustomDateRange | null>(null);
  const [granularity, setGranularity] = useState<TimelineGranularity>('auto');
  const [chartMode, setChartMode] = useState<ChartMetricMode>('sales');
  const [sort, setSort] = useState<TimelineSort>('date_desc');
  const [hideZeroDays, setHideZeroDays] = useState(true);
  const [selectedChartKey, setSelectedChartKey] = useState<string | null>(null);
  const [activeRow, setActiveRow] = useState<TimelineRow | null>(null);
  const [exporting, setExporting] = useState(false);

  const dateParams = useMemo(() => resolveDateRange(preset, customRange), [customRange, preset]);
  const apiRange = mapPresetToApiRange(preset);

  const query = useTimelineAnalytics(
    {
      range: apiRange,
      date_from: apiRange === 'custom' ? dateParams.date_from : undefined,
      date_to: apiRange === 'custom' ? dateParams.date_to : undefined,
      granularity,
      include_zero_days: !hideZeroDays,
      sort,
      limit: 366,
      offset: 0,
    },
    canViewReports
  );

  const data = query.data;
  const rows = data?.rows ?? [];
  const totals = data?.totals;
  const resolvedGran = data?.granularity ?? 'day';

  const peakValue = useMemo(() => {
    let maxV = 0;
    for (const r of rows) {
      maxV = Math.max(maxV, Number(r.net_sales) || 0);
    }
    return maxV;
  }, [rows]);

  const handleOpenBills = useCallback(
    (from: string, to: string) => {
      router.push({ pathname: routes.billing.invoices, params: { date_from: from, date_to: to } });
    },
    [router]
  );

  const handleOpenPurchases = useCallback(
    (from: string, to: string) => {
      router.push({ pathname: routes.purchases.list, params: { date_from: from, date_to: to } });
    },
    [router]
  );

  const handleExportCsv = async () => {
    setExporting(true);
    try {
      const res = await httpClient.get<string>('/reports/export', {
        params: {
          type: 'day_by_day',
          format: 'csv',
          range: 'custom',
          date_from: `${data?.range_start ?? dateParams.date_from}T00:00:00`,
          date_to: `${data?.range_end ?? dateParams.date_to}T23:59:59`,
        },
        responseType: 'text',
      });
      await saveAndShareFile({
        content: typeof res.data === 'string' ? res.data : JSON.stringify(res.data),
        fileName: `bahihisab-day-by-day-${data?.range_start ?? 'range'}.csv`,
        mimeType: 'text/csv',
        dialogTitle: 'Export Day-by-Day Report (CSV)',
      });
      toast.success('Day-by-day report exported');
    } catch {
      toast.error('Export failed. Please try again.');
    } finally {
      setExporting(false);
    }
  };

  const renderItem = useCallback(
    ({ item }: { item: TimelineRow }) => (
      <DayBreakdownRow
        row={item}
        peakValue={peakValue}
        canViewProfit={canViewProfit}
        granularity={resolvedGran}
        onPress={setActiveRow}
      />
    ),
    [canViewProfit, peakValue, resolvedGran]
  );

  const listHeader = (
    <AppContainer className="gap-3 pb-3 pt-3">
      {/* Presets + Custom Calendar Picker */}
      <DateRangeFilterChips
        value={preset}
        onChange={(next) => {
          setPreset(next);
          setGranularity('auto');
          setSelectedChartKey(null);
        }}
        customRange={customRange}
        onCustomRangeChange={(r) => {
          setCustomRange(r);
          setGranularity('auto');
          setSelectedChartKey(null);
        }}
      />

      {/* Granularity Toggle */}
      <View className="flex-row items-center justify-between">
        <View className="flex-row rounded-xl border border-border bg-muted p-0.5">
          {GRANULARITY_OPTIONS.map((g) => {
            const active = resolvedGran === g.key;
            return (
              <Pressable
                key={g.key}
                onPress={() => {
                  setGranularity(g.key);
                  setSelectedChartKey(null);
                }}
                className={cn(
                  'rounded-lg px-3.5 py-1.5 active:opacity-80',
                  active ? 'bg-secondary' : 'bg-transparent'
                )}>
                <Text
                  size="c1"
                  className={cn('font-bold', active ? 'text-white' : 'text-muted-foreground')}>
                  {g.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <Pressable
          onPress={() => setHideZeroDays((v) => !v)}
          className={cn(
            'flex-row items-center gap-1.5 rounded-full border px-3 py-1.5 active:opacity-80',
            hideZeroDays ? 'border-primary bg-emerald-soft' : 'border-border bg-card'
          )}>
          <Ionicons
            name={hideZeroDays ? 'eye-off-outline' : 'eye-outline'}
            size={14}
            color={hideZeroDays ? colors.primary : colors.mutedForeground}
          />
          <Text
            size="c1"
            className={cn('font-bold', hideZeroDays ? 'text-primary' : 'text-muted-foreground')}>
            Hide ₹0
          </Text>
        </Pressable>
      </View>

      {/* 2x2 Summary KPI Strip */}
      {totals && (
        <View className="flex-row flex-wrap gap-2.5">
          <View className="w-[47%] flex-grow rounded-2xl border border-border bg-card p-3.5">
            <Text size="c1" variant="muted">
              Net Sales ({totals.bill_count})
            </Text>
            <MoneyText amount={totals.net_sales} size="s1" className="mt-0.5 font-bold text-primary" />
          </View>
          <View className="w-[47%] flex-grow rounded-2xl border border-border bg-card p-3.5">
            <Text size="c1" variant="muted">
              Purchases ({totals.purchase_count})
            </Text>
            <MoneyText
              amount={totals.purchase_total}
              size="s1"
              className="mt-0.5 font-bold text-warning-dark"
            />
          </View>
          <View className="w-[47%] flex-grow rounded-2xl border border-border bg-card p-3.5">
            <Text size="c1" variant="muted">
              Exp + Waste
            </Text>
            <MoneyText
              amount={Number(totals.expense_total) + Number(totals.waste_loss)}
              size="s1"
              className="mt-0.5 font-bold text-error"
            />
          </View>
          <View className="w-[47%] flex-grow rounded-2xl border border-border bg-card p-3.5">
            <Text size="c1" variant="muted">
              {canViewProfit ? 'Net Profit' : 'Net Cashflow'}
            </Text>
            <MoneyText
              amount={canViewProfit ? (totals.net_profit ?? '0.00') : totals.net_cashflow}
              size="s1"
              className={cn(
                'mt-0.5 font-bold',
                Number(canViewProfit ? totals.net_profit : totals.net_cashflow) < 0
                  ? 'text-error'
                  : 'text-secondary dark:text-primary'
              )}
            />
          </View>
        </View>
      )}

      {/* Interactive Chart */}
      <AnalyticsBarChart
        series={data?.chart_series ?? []}
        mode={chartMode}
        onModeChange={setChartMode}
        selectedKey={selectedChartKey}
        onSelectPoint={(pt: TimelineChartPoint) => setSelectedChartKey(pt.key)}
        onOpenBills={(pt) => handleOpenBills(pt.date_from, pt.date_to)}
        canViewProfit={canViewProfit}
      />

      {/* Sort Row Header */}
      <View className="mt-1 flex-row items-center justify-between">
        <Text size="p2" className="font-bold text-foreground">
          {resolvedGran === 'day'
            ? 'Day-by-Day List'
            : resolvedGran === 'week'
              ? 'Weekly List'
              : 'Monthly List'}{' '}
          ({rows.length})
        </Text>
      </View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: 6 }}>
        {SORT_OPTIONS.map((opt) => {
          const active = sort === opt.key;
          return (
            <Pressable
              key={opt.key}
              onPress={() => setSort(opt.key)}
              className={cn(
                'rounded-full border px-3 py-1 active:opacity-80',
                active ? 'border-primary bg-emerald-soft' : 'border-border bg-card'
              )}>
              <Text
                size="c1"
                className={cn('font-semibold', active ? 'text-primary' : 'text-muted-foreground')}>
                {opt.label}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </AppContainer>
  );

  if (!canViewReports) {
    return (
      <ScreenContainer>
        <Header title="Sales & Purchase Analytics" showBackButton />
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
        title="Sales & Purchase Analytics"
        subtitle={
          data
            ? formatDateRangeLabel(data.range_start, data.range_end, true)
            : 'Day-by-day visual ledger'
        }
        showBackButton
        rightActions={
          <Pressable
            onPress={handleExportCsv}
            disabled={exporting || !data}
            className="h-10 w-10 items-center justify-center rounded-full border border-border bg-card active:opacity-70">
            {exporting ? (
              <ActivityIndicator size="small" color={colors.primary} />
            ) : (
              <Ionicons name="download-outline" size={18} color={colors.primary} />
            )}
          </Pressable>
        }
      />

      {query.isLoading && !data ? (
        <LoadingState />
      ) : query.isError ? (
        <EmptyState
          type="error"
          title="Could not load analytics"
          description={query.error?.message || 'Please retry.'}
          actionLabel="Retry"
          onAction={() => query.refetch()}
        />
      ) : (
        <SafeFlashList
          data={rows}
          keyExtractor={(item) => item.key}
          renderItem={renderItem}
          ListHeaderComponent={listHeader}
          contentContainerStyle={normalScrollStyle}
          refreshControl={
            <RefreshControl
              refreshing={query.isRefetching}
              onRefresh={() => void query.refetch()}
              colors={[colors.primary]}
              tintColor={isDark ? colors.white : colors.primary}
            />
          }
          ListEmptyComponent={
            <EmptyState
              icon="bar-chart-outline"
              title="No activity in this range"
              description="Try expanding the date range or turning off Hide ₹0."
            />
          }
        />
      )}

      <DayDetailSheet
        row={activeRow}
        granularity={resolvedGran}
        canViewProfit={canViewProfit}
        onClose={() => setActiveRow(null)}
        onViewSaleBills={handleOpenBills}
        onViewPurchaseBills={handleOpenPurchases}
        onDrillToDays={(from, to) => {
          setCustomRange({ date_from: from, date_to: to });
          setPreset('custom');
          setGranularity('day');
          setSelectedChartKey(null);
        }}
      />
    </ScreenContainer>
  );
};
