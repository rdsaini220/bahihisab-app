import React, { memo, useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, View } from 'react-native';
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
import { Input } from '@/components/ui/atoms/Input';
import { Text } from '@/components/ui/atoms/Text';
import { Header } from '@/components/ui/organisms/Header';
import { AppContainer } from '@/components/ui/templates/AppContainer';
import { ScreenContainer } from '@/components/ui/templates/ScreenContainer';
import { useVerticalConfig } from '@/core/config/verticalConfig';
import { useSafeAreaPadding } from '@/core/hooks/useSafeAreaPadding';
import { useTheme } from '@/core/hooks/useTheme';
import { httpClient } from '@/core/lib/axios';
import { formatDateRangeLabel } from '@/core/utils/dateRange';
import { saveAndShareFile } from '@/core/utils/fileExport';
import { useInvoices } from '@/features/billing/api/useBillingApi';
import type { Invoice, PaymentStatus } from '@/types/pos';
import { cn } from '@/utils/cn';

const SafeFlashList = FlashList as unknown as React.ComponentType<FlashListProps<Invoice>>;
const PAGE_SIZE = 50;

const STATUS_CHIPS: Array<{ key: 'all' | PaymentStatus; label: string }> = [
  { key: 'all', label: 'All Status' },
  { key: 'paid', label: 'Paid' },
  { key: 'partial', label: 'Partial' },
  { key: 'pending', label: 'Due' },
  { key: 'void', label: 'Void' },
];

const InvoiceListRow = memo<{ invoice: Invoice; onPress: (id: string) => void }>(
  ({ invoice, onPress }) => (
    <Pressable
      onPress={() => onPress(invoice.id)}
      className="mx-4 mb-2.5 flex-row items-center justify-between rounded-2xl border border-border/60 bg-card p-3.5 active:opacity-70">
      <View className="min-w-0 flex-1 pr-3">
        <Text
          size="p2"
          className="font-bold text-foreground"
          style={{ fontVariant: ['tabular-nums'] }}>
          {invoice.invoice_number}
        </Text>
        <Text size="c1" variant="muted" className="mt-0.5 capitalize" numberOfLines={1}>
          {invoice.customer_name || 'Walk-in'} • {invoice.payment_mode}
          {invoice.vehicle_number ? ` • ${invoice.vehicle_number}` : ''}
          {invoice.created_at ? ` • ${invoice.created_at.slice(0, 10)}` : ''}
        </Text>
      </View>
      <View className="items-end">
        <MoneyText amount={invoice.total_amount} size="p2" className="font-bold text-foreground" />
        <View
          className={cn(
            'mt-1 rounded-full px-2 py-0.5',
            invoice.payment_status === 'paid'
              ? 'bg-success-soft'
              : invoice.payment_status === 'void'
                ? 'bg-error-soft'
                : 'bg-warning-soft'
          )}>
          <Text
            size="c1"
            className={cn(
              'font-semibold capitalize',
              invoice.payment_status === 'paid'
                ? 'text-success-dark'
                : invoice.payment_status === 'void'
                  ? 'text-error-dark'
                  : 'text-warning-dark'
            )}>
            {invoice.payment_status}
          </Text>
        </View>
      </View>
    </Pressable>
  )
);

InvoiceListRow.displayName = 'InvoiceListRow';

interface AllInvoicesScreenProps {
  onSelectInvoice: (invoiceId: string) => void;
  initialDateFrom?: string;
  initialDateTo?: string;
}

export const AllInvoicesScreen: React.FC<AllInvoicesScreenProps> = ({
  onSelectInvoice,
  initialDateFrom,
  initialDateTo,
}) => {
  const { colors, isDark } = useTheme();
  const { normalScrollStyle } = useSafeAreaPadding();
  const vertical = useVerticalConfig();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | PaymentStatus>('all');
  const [datePreset, setDatePreset] = useState<DateRangePreset>(
    initialDateFrom && initialDateTo ? 'custom' : 'all'
  );
  const [customRange, setCustomRange] = useState<CustomDateRange | null>(
    initialDateFrom && initialDateTo
      ? { date_from: initialDateFrom, date_to: initialDateTo }
      : null
  );
  const [offset, setOffset] = useState(0);
  const [accumulated, setAccumulated] = useState<Invoice[]>([]);
  const [exporting, setExporting] = useState(false);

  const dateParams = useMemo(
    () => resolveDateRange(datePreset, customRange),
    [customRange, datePreset]
  );

  // Reset pagination whenever filters change
  const filterKey = `${search.trim()}|${statusFilter}|${dateParams.date_from ?? ''}|${dateParams.date_to ?? ''}`;
  useEffect(() => {
    setOffset(0);
    setAccumulated([]);
  }, [filterKey]);

  const query = useInvoices({
    doc_type: 'bill',
    search: search.trim() || undefined,
    payment_status: statusFilter === 'all' ? undefined : statusFilter,
    ...dateParams,
    limit: PAGE_SIZE,
    offset,
  });

  useEffect(() => {
    const items = query.data?.items;
    if (!items) return;
    if (offset === 0) {
      setAccumulated(items);
    } else if (items.length > 0) {
      setAccumulated((prev) => {
        const seen = new Set(prev.map((p) => p.id));
        const merged = [...prev];
        for (const it of items) {
          if (!seen.has(it.id)) merged.push(it);
        }
        return merged;
      });
    }
  }, [offset, query.data?.items]);

  const total = query.data?.total ?? accumulated.length;
  const summary = query.data?.summary;
  const hasMore = accumulated.length < total;

  const handleLoadMore = useCallback(() => {
    if (!hasMore || query.isFetching) return;
    setOffset((prev) => prev + PAGE_SIZE);
  }, [hasMore, query.isFetching]);

  const handleExportCsv = async () => {
    setExporting(true);
    try {
      const params: Record<string, string> = { type: 'sales', format: 'csv' };
      if (dateParams.date_from && dateParams.date_to) {
        params.range = 'custom';
        params.date_from = `${dateParams.date_from}T00:00:00`;
        params.date_to = `${dateParams.date_to}T23:59:59`;
      } else {
        params.range = 'all';
      }
      const res = await httpClient.get<string>('/reports/export', {
        params,
        responseType: 'text',
      });
      await saveAndShareFile({
        content: typeof res.data === 'string' ? res.data : JSON.stringify(res.data),
        fileName: `bahihisab-sales-${dateParams.date_from ?? 'all'}.csv`,
        mimeType: 'text/csv',
        dialogTitle: 'Export Sale Bills (CSV)',
      });
      toast.success('Sale bills exported');
    } catch {
      toast.error('Export failed. Please try again.');
    } finally {
      setExporting(false);
    }
  };

  const renderItem = useCallback(
    ({ item }: { item: Invoice }) => (
      <InvoiceListRow invoice={item} onPress={onSelectInvoice} />
    ),
    [onSelectInvoice]
  );

  const keyExtractor = useCallback((item: Invoice) => item.id, []);

  return (
    <ScreenContainer>
      <Header
        title="All Bills"
        subtitle={
          dateParams.date_from
            ? formatDateRangeLabel(dateParams.date_from, dateParams.date_to, true)
            : `${total} bills`
        }
        showBackButton
        rightActions={
          <Pressable
            onPress={handleExportCsv}
            disabled={exporting}
            className="h-10 w-10 items-center justify-center rounded-full border border-border bg-card active:opacity-70">
            {exporting ? (
              <ActivityIndicator size="small" color={colors.primary} />
            ) : (
              <Ionicons name="download-outline" size={18} color={colors.primary} />
            )}
          </Pressable>
        }
      />

      <AppContainer className="gap-2.5 pb-2 pt-3">
        <Input
          value={search}
          onChangeText={setSearch}
          placeholder={
            vertical.supportsVehicleDetails
              ? 'Search bill #, name, or vehicle no...'
              : 'Search invoice # or customer...'
          }
          leftIcon="search-outline"
          rightIcon={search.length > 0 ? 'close-circle' : undefined}
          onRightIconPress={search.length > 0 ? () => setSearch('') : undefined}
          className="min-h-12 rounded-full"
        />

        <DateRangeFilterChips
          value={datePreset}
          onChange={setDatePreset}
          customRange={customRange}
          onCustomRangeChange={setCustomRange}
        />

        {/* Status Chips */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 6, paddingVertical: 1 }}>
          {STATUS_CHIPS.map((sc) => {
            const active = statusFilter === sc.key;
            return (
              <Pressable
                key={sc.key}
                onPress={() => setStatusFilter(sc.key)}
                className={cn(
                  'rounded-full border px-3 py-1 active:opacity-80',
                  active ? 'border-primary bg-emerald-soft' : 'border-border/70 bg-card'
                )}>
                <Text
                  size="c1"
                  className={cn('font-semibold', active ? 'text-primary' : 'text-muted-foreground')}>
                  {sc.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* Server-Computed Range Summary Strip */}
        {summary && (
          <View className="flex-row items-center justify-between rounded-2xl border border-primary/25 bg-emerald-soft px-3.5 py-2.5">
            <View>
              <Text size="c1" variant="muted">
                {summary.count} Bills Total
              </Text>
              <MoneyText
                amount={summary.total_amount}
                size="p2"
                className="font-bold text-secondary dark:text-primary"
              />
            </View>
            <View className="items-center">
              <Text size="c1" variant="muted">
                Paid
              </Text>
              <MoneyText amount={summary.paid_amount} size="c1" className="font-bold text-primary" />
            </View>
            <View className="items-end">
              <Text size="c1" variant="muted">
                Due
              </Text>
              <MoneyText
                amount={summary.due_amount}
                size="c1"
                className="font-bold text-warning-dark"
              />
            </View>
          </View>
        )}
      </AppContainer>

      {query.isLoading && accumulated.length === 0 ? (
        <LoadingState />
      ) : query.isError && accumulated.length === 0 ? (
        <EmptyState
          type="error"
          title="Failed to load bills"
          description={query.error?.message || 'Please retry.'}
          actionLabel="Retry"
          onAction={() => query.refetch()}
        />
      ) : (
        <SafeFlashList
          data={accumulated}
          renderItem={renderItem}
          keyExtractor={keyExtractor}
          onEndReached={handleLoadMore}
          onEndReachedThreshold={0.4}
          contentContainerStyle={{ ...normalScrollStyle, paddingTop: 6 }}
          ListFooterComponent={
            hasMore ? (
              <View className="items-center py-4">
                <ActivityIndicator color={colors.primary} />
              </View>
            ) : accumulated.length > 0 ? (
              <Text size="c1" variant="muted" className="py-3 text-center">
                Showing {accumulated.length} of {total} bills
              </Text>
            ) : null
          }
          refreshControl={
            <RefreshControl
              refreshing={query.isRefetching && offset === 0}
              onRefresh={() => {
                setOffset(0);
                void query.refetch();
              }}
              colors={[colors.primary]}
              tintColor={isDark ? colors.white : colors.primary}
            />
          }
          ListEmptyComponent={
            <EmptyState
              icon="receipt-outline"
              title="No bills found"
              description="Try another date range, status, or search term."
            />
          }
        />
      )}
    </ScreenContainer>
  );
};
