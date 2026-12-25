import React, { useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, RefreshControl, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  DateRangeFilterChips,
  resolveDateRange,
  type DateRangePreset,
} from '@/components/pos/DateRangeFilterChips';
import { EmptyState } from '@/components/feedback/EmptyState';
import { Input } from '@/components/ui/atoms/Input';
import { Text } from '@/components/ui/atoms/Text';
import { Header } from '@/components/ui/organisms/Header';
import { AppContainer } from '@/components/ui/templates/AppContainer';
import { ScreenContainer } from '@/components/ui/templates/ScreenContainer';
import { useSafeAreaPadding } from '@/core/hooks/useSafeAreaPadding';
import { useTheme } from '@/core/hooks/useTheme';
import { usePurchases } from '../api/usePurchasesApi';
import type { Purchase } from '@/types/pos';

type FilterTab = 'all' | 'unpaid' | 'returns';

interface PurchaseHistoryScreenProps {
  onBack: () => void;
  onScanNewPurchase: () => void;
  onSelectPurchase: (purchaseId: string) => void;
  onPaySupplier: (purchase: Purchase) => void;
}

function fmtMoney(val?: string | number | null): string {
  const n = Number(val ?? 0);
  if (!Number.isFinite(n)) return '₹0';
  return `₹${Math.abs(n).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
}

export const PurchaseHistoryScreen: React.FC<PurchaseHistoryScreenProps> = ({
  onBack,
  onScanNewPurchase,
  onSelectPurchase,
  onPaySupplier,
}) => {
  const { colors } = useTheme();
  const { normalScrollStyle } = useSafeAreaPadding();
  const [filter, setFilter] = useState<FilterTab>('all');
  const [datePreset, setDatePreset] = useState<DateRangePreset>('all');
  const [search, setSearch] = useState('');

  const dateParams = resolveDateRange(datePreset);
  const query = usePurchases({
    status: filter,
    search: search.trim() || undefined,
    ...dateParams,
    limit: 50,
  });
  const items = query.data?.items ?? [];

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

          {!isReturn && due > 0 && item.party_id ? (
            <Pressable
              onPress={(e) => {
                e.stopPropagation();
                onPaySupplier(item);
              }}
              className="min-h-9 items-center justify-center rounded-full bg-secondary px-4 active:opacity-80">
              <Text size="c1" className="font-bold text-white">
                Pay Now
              </Text>
            </Pressable>
          ) : (
            <View className="flex-row items-center gap-1">
              <Text size="c1" variant="muted" className="font-semibold">
                View Details
              </Text>
              <Ionicons name="chevron-forward" size={14} color={colors.mutedForeground} />
            </View>
          )}
        </View>
      </Pressable>
    );
  };

  return (
    <ScreenContainer>
      <Header
        title="Supplier Bills"
        onBackPress={onBack}
        rightActions={
          <Pressable
            onPress={onScanNewPurchase}
            className="min-h-9 flex-row items-center gap-1 rounded-full bg-secondary px-3.5 active:opacity-80">
            <Ionicons name="camera-outline" size={15} color={colors.highlight} />
            <Text size="c1" className="font-bold text-white">
              Scan Bill
            </Text>
          </Pressable>
        }
      />
      <AppContainer className="flex-1 pt-4">
        <View className="mb-3 shrink-0 flex-row rounded-full border border-border bg-muted p-1">
          {(
            [
              { key: 'all', label: 'All' },
              { key: 'unpaid', label: 'Unpaid / Partial' },
              { key: 'returns', label: 'Returns' },
            ] as const
          ).map((t) => {
            const active = filter === t.key;
            return (
              <Pressable
                key={t.key}
                onPress={() => setFilter(t.key)}
                className={`min-h-10 flex-1 items-center justify-center rounded-full ${
                  active ? 'bg-secondary' : 'bg-transparent'
                }`}>
                <Text
                  size="c1"
                  className={`font-bold ${active ? 'text-white' : 'text-muted-foreground'}`}>
                  {t.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <View className="mb-2.5">
          <Input
            value={search}
            onChangeText={setSearch}
            placeholder="Search supplier name or bill #..."
            leftIcon="search-outline"
            rightIcon={search.length > 0 ? 'close-circle' : undefined}
            onRightIconPress={search.length > 0 ? () => setSearch('') : undefined}
            className="min-h-12 rounded-full"
          />
        </View>

        <DateRangeFilterChips value={datePreset} onChange={setDatePreset} className="mb-3" />

        {query.isLoading ? (
          <View className="flex-1 items-center justify-center">
            <ActivityIndicator size="large" color={colors.primary} />
          </View>
        ) : (
          <FlatList
            data={items}
            keyExtractor={(item) => item.id}
            renderItem={renderItem}
            contentContainerStyle={normalScrollStyle}
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl
                refreshing={query.isRefetching}
                onRefresh={() => void query.refetch()}
                tintColor={colors.primary}
              />
            }
            ListEmptyComponent={
              <EmptyState
                icon="document-text-outline"
                title="No purchase bills found"
                description="Try changing the date filter or scan a supplier bill."
                actionLabel="Scan Purchase Bill"
                onAction={onScanNewPurchase}
                className="mt-4"
              />
            }
          />
        )}
      </AppContainer>
    </ScreenContainer>
  );
};
