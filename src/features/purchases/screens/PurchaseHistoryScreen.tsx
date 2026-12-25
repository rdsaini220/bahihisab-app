import React, { useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, RefreshControl, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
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
  onPaySupplier,
}) => {
  const { colors } = useTheme();
  const { normalScrollStyle } = useSafeAreaPadding();
  const [filter, setFilter] = useState<FilterTab>('all');

  const query = usePurchases({ status: filter });
  const items = query.data?.items ?? [];

  const renderItem = ({ item }: { item: Purchase }) => {
    const due = Number(item.due_amount ?? 0);
    const paid = Number(item.paid_amount ?? 0);
    const isReturn = item.doc_type === 'purchase_return';
    const isPaid = item.payment_status === 'paid' || (!isReturn && due <= 0 && paid > 0);

    return (
      <View className="mb-3 rounded-2xl border border-border bg-card p-4">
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
            <Text size="p1" className="font-bold text-foreground tabular-nums">
              {fmtMoney(item.total_amount)}
            </Text>
            <Text
              size="c1"
              className={`font-semibold tabular-nums ${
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
                <Text
                  size="c1"
                  className="font-bold text-warning-dark dark:text-warning">
                  Plan: {item.planned_pay_date}
                </Text>
              </View>
            ) : (
              <View className="rounded-full bg-muted px-3 py-1">
                <Text size="c1" variant="muted" className="font-semibold capitalize">
                  {item.ocr_status}
                </Text>
              </View>
            )}
          </View>

          {!isReturn && due > 0 && item.party_id ? (
            <Pressable
              onPress={() => onPaySupplier(item)}
              className="min-h-9 items-center justify-center rounded-full bg-secondary px-4 active:opacity-80">
              <Text size="c1" className="font-bold text-white">
                Pay Now
              </Text>
            </Pressable>
          ) : null}
        </View>
      </View>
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
      <AppContainer className="flex-1 pt-3">

        <View className="mb-4 flex-row rounded-full border border-border bg-muted p-1">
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

        {query.isLoading ? (
          <ActivityIndicator className="mt-12" size="large" color={colors.primary} />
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
              <View className="mt-10 items-center rounded-2xl border border-dashed border-border bg-card p-8">
                <Ionicons name="receipt-outline" size={36} color={colors.mutedForeground} />
                <Text size="p1" className="mt-2 font-bold text-foreground">
                  No supplier bills here
                </Text>
                <Text size="c1" variant="muted" className="mt-1 text-center">
                  Scan a distributor invoice with OCR or import a Smart QR bill.
                </Text>
              </View>
            }
          />
        )}
      </AppContainer>
    </ScreenContainer>
  );
};
