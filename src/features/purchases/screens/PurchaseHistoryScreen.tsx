import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, RefreshControl, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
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
import { SearchBar } from '@/components/ui/molecules/SearchBar';
import { Text } from '@/components/ui/atoms/Text';
import { Header } from '@/components/ui/organisms/Header';
import { AppContainer } from '@/components/ui/templates/AppContainer';
import { ScreenContainer } from '@/components/ui/templates/ScreenContainer';
import { useSearchQuery } from '@/core/hooks/useDebounce';
import { useSafeAreaPadding } from '@/core/hooks/useSafeAreaPadding';
import { useTheme } from '@/core/hooks/useTheme';
import { httpClient } from '@/core/lib/axios';
import { formatDateRangeLabel } from '@/core/utils/dateRange';
import { saveAndShareFile } from '@/core/utils/fileExport';
import { usePurchases } from '../api/usePurchasesApi';
import type { Purchase } from '@/types/pos';

type FilterTab = 'all' | 'unpaid' | 'returns';
const PAGE_SIZE = 50;

interface PurchaseHistoryScreenProps {
  onBack: () => void;
  onScanNewPurchase: () => void;
  onSelectPurchase: (purchaseId: string) => void;
  onPaySupplier: (purchase: Purchase) => void;
  initialDateFrom?: string;
  initialDateTo?: string;
}

function fmtMoney(val?: string | number | null): string {
  const n = Number(val ?? 0);
  if (!Number.isFinite(n)) return '₹0';
  const abs = Math.abs(n);
  const digits = Number.isInteger(abs) ? 0 : 2;
  return `₹${abs.toLocaleString('en-IN', { minimumFractionDigits: digits, maximumFractionDigits: 2 })}`;
}

export const PurchaseHistoryScreen: React.FC<PurchaseHistoryScreenProps> = ({
  onBack,
  onScanNewPurchase,
  onSelectPurchase,
  onPaySupplier,
  initialDateFrom,
  initialDateTo,
}) => {
  const { colors } = useTheme();
  const { t } = useTranslation();
  const { normalScrollStyle } = useSafeAreaPadding();
  const [filter, setFilter] = useState<FilterTab>('all');
  const [datePreset, setDatePreset] = useState<DateRangePreset>(
    initialDateFrom && initialDateTo ? 'custom' : 'all'
  );
  const [customRange, setCustomRange] = useState<CustomDateRange | null>(
    initialDateFrom && initialDateTo
      ? { date_from: initialDateFrom, date_to: initialDateTo }
      : null
  );
  const [search, setSearch] = useState('');
  const debouncedSearch = useSearchQuery(search);
  const [offset, setOffset] = useState(0);
  const [accumulated, setAccumulated] = useState<Purchase[]>([]);
  const [exporting, setExporting] = useState(false);

  const dateParams = useMemo(
    () => resolveDateRange(datePreset, customRange),
    [customRange, datePreset]
  );

  const filterKey = `${filter}|${debouncedSearch}|${dateParams.date_from ?? ''}|${dateParams.date_to ?? ''}`;
  useEffect(() => {
    setOffset(0);
    setAccumulated([]);
  }, [filterKey]);

  const query = usePurchases({
    status: filter,
    search: debouncedSearch || undefined,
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
      const params: Record<string, string> = { type: 'purchases', format: 'csv' };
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
        fileName: `bahihisab-purchases-${dateParams.date_from ?? 'all'}.csv`,
        mimeType: 'text/csv',
        dialogTitle: 'Export Purchases (CSV)',
      });
      toast.success('Purchases exported');
    } catch {
      toast.error('Export failed. Please try again.');
    } finally {
      setExporting(false);
    }
  };

  const renderItem = ({ item }: { item: Purchase }) => {
    const due = Number(item.due_amount ?? 0);
    const paid = Number(item.paid_amount ?? 0);
    const isReturn = item.doc_type === 'purchase_return';
    const isPaid = item.payment_status === 'paid' || (!isReturn && due <= 0 && paid > 0);

    return (
      <Pressable
        onPress={() => onSelectPurchase(item.id)}
        className={`mb-3 rounded-2xl border bg-card p-4 active:opacity-80 ${
          isReturn ? 'border-error/40' : 'border-border'
        }`}>
        <View className="flex-row items-start justify-between">
          <View className="min-w-0 flex-1 pr-3">
            <Text size="p1" numberOfLines={1} className="font-bold text-foreground">
              {item.supplier_name || 'Supplier Bill'}
            </Text>
            <Text size="c1" variant="muted" className="mt-0.5">
              {item.invoice_no ? `#${item.invoice_no} • ` : ''}
              {item.invoice_date || item.created_at?.slice(0, 10) || 'Draft'}
            </Text>
          </View>
          <View className="items-end">
            <Text
              size="p1"
              style={{ fontVariant: ['tabular-nums'] }}
              className="font-bold text-foreground">
              {fmtMoney(item.total_amount)}
            </Text>
            <Text
              size="c1"
              style={{ fontVariant: ['tabular-nums'] }}
              className={`font-semibold ${
                isReturn
                  ? 'text-primary'
                  : isPaid
                    ? 'text-primary'
                    : 'text-warning-dark dark:text-warning'
              }`}>
              {isReturn ? 'Return' : isPaid ? 'Paid' : `Due: ${fmtMoney(due)}`}
            </Text>
          </View>
        </View>

        <View className="mt-3 flex-row items-center justify-between border-t border-border/50 pt-3">
          <View className="flex-row items-center gap-2">
            {item.planned_pay_date && due > 0 ? (
              <View className="rounded-full bg-warning-soft px-3 py-1">
                <Text size="c1" className="font-bold text-warning-dark dark:text-warning">
                  Plan: {item.planned_pay_date}
                </Text>
              </View>
            ) : isReturn ? (
              <View className="rounded-full bg-error-soft px-3 py-1">
                <Text size="c1" className="font-bold text-error-dark dark:text-error">
                  Return
                </Text>
              </View>
            ) : (
              <View className="rounded-full bg-muted px-3 py-1">
                <Text size="c1" variant="muted" className="font-semibold capitalize">
                  {item.ocr_status === 'confirmed' ? 'Stock In' : item.ocr_status}
                </Text>
              </View>
            )}
          </View>
          {!isReturn && due > 0 && item.party_id && (
            <Pressable
              onPress={() => onPaySupplier(item)}
              className="flex-row items-center gap-1 rounded-full bg-secondary px-3 py-1.5 active:opacity-80">
              <Ionicons name="wallet-outline" size={14} color="#FFFFFF" />
              <Text size="c1" className="font-bold text-white">
                Pay
              </Text>
            </Pressable>
          )}
        </View>
      </Pressable>
    );
  };

  return (
    <ScreenContainer>
      <Header
        title="Purchase Bills"
        subtitle={
          dateParams.date_from
            ? formatDateRangeLabel(dateParams.date_from, dateParams.date_to, true)
            : `${total} bills`
        }
        onBackPress={onBack}
        rightActions={
          <View className="flex-row items-center gap-2">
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
            <Pressable
              onPress={onScanNewPurchase}
              className="flex-row items-center gap-1 rounded-full bg-secondary px-3.5 py-2 active:opacity-80">
              <Ionicons name="scan-outline" size={16} color={colors.highlight} />
              <Text size="c1" className="font-bold text-white">
                Scan Bill
              </Text>
            </Pressable>
          </View>
        }
      />

      <AppContainer className="flex-1 pt-3">
        <SearchBar
          value={search}
          onChangeText={setSearch}
          onClear={() => setSearch('')}
          placeholder="Search supplier, phone, or bill #..."
          className="mb-2.5"
        />

        <DateRangeFilterChips
          value={datePreset}
          onChange={setDatePreset}
          customRange={customRange}
          onCustomRangeChange={setCustomRange}
          className="mb-2.5"
        />

        <View className="mb-2.5 flex-row rounded-full border border-border bg-muted p-1">
          {(
            [
              { key: 'all', label: 'All Bills' },
              { key: 'unpaid', label: 'Unpaid / Due' },
              { key: 'returns', label: 'Returns' },
            ] as const
          ).map((t) => {
            const active = filter === t.key;
            return (
              <Pressable
                key={t.key}
                onPress={() => setFilter(t.key)}
                className={`min-h-9 flex-1 items-center justify-center rounded-full ${
                  active ? 'bg-secondary' : ''
                }`}>
                <Text
                  size="c1"
                  className={active ? 'font-bold text-white' : 'font-semibold text-muted-foreground'}>
                  {t.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {summary && (
          <View className="mb-3 flex-row items-center justify-between rounded-2xl border border-warning/30 bg-warning-soft px-3.5 py-2.5">
            <View>
              <Text size="c1" variant="muted">
                {summary.count} Bills
              </Text>
              <MoneyText
                amount={summary.total_amount}
                size="p2"
                className="font-bold text-foreground"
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

        {query.isLoading && accumulated.length === 0 ? (
          <LoadingState title={t('loading.purchases')} />
        ) : (
          <FlatList
            data={accumulated}
            keyExtractor={(item) => item.id}
            renderItem={renderItem}
            onEndReached={handleLoadMore}
            onEndReachedThreshold={0.4}
            contentContainerStyle={normalScrollStyle}
            ListFooterComponent={
              hasMore ? (
                <View className="items-center py-4">
                  <ActivityIndicator color={colors.primary} />
                </View>
              ) : accumulated.length > 0 ? (
                <Text size="c1" variant="muted" className="py-3 text-center">
                  Showing {accumulated.length} of {total} purchases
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
                tintColor={colors.primary}
              />
            }
            ListEmptyComponent={
              <EmptyState
                icon="document-text-outline"
                title="No purchase bills"
                description="Try another date range or scan a supplier bill."
                actionLabel="Scan Purchase Bill"
                onAction={onScanNewPurchase}
              />
            }
          />
        )}
      </AppContainer>
    </ScreenContainer>
  );
};
