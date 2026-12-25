import React, { useState } from 'react';
import { Pressable, RefreshControl, ScrollView, View } from 'react-native';
import { EmptyState } from '@/components/feedback/EmptyState';
import { LoadingState } from '@/components/feedback/LoadingState';
import { Button } from '@/components/ui/atoms/Button';
import { Text } from '@/components/ui/atoms/Text';
import { Header } from '@/components/ui/organisms/Header';
import { AppContainer } from '@/components/ui/templates/AppContainer';
import { ScreenContainer } from '@/components/ui/templates/ScreenContainer';
import { useSafeAreaPadding } from '@/core/hooks/useSafeAreaPadding';
import { useTheme } from '@/core/hooks/useTheme';
import { useInventoryAlerts } from '@/features/inventory/api/useInventoryApi';
import type { Product } from '@/types/pos';
import { cn } from '@/utils/cn';
import { formatQty } from '@/utils/money';

type AlertTab = 'expiring' | 'out_of_stock' | 'low_stock';

interface StockAlertsScreenProps {
  onMoveToWaste: (product: { id: string; name: string; unitCost: string }) => void;
  onRestock: (productId: string) => void;
}

export const StockAlertsScreen: React.FC<StockAlertsScreenProps> = ({
  onMoveToWaste,
  onRestock,
}) => {
  const { colors, isDark } = useTheme();
  const { normalScrollStyle } = useSafeAreaPadding();
  const [tab, setTab] = useState<AlertTab>('expiring');
  const query = useInventoryAlerts();

  const expiring = query.data?.expiring_soon ?? [];
  const outOfStock = query.data?.out_of_stock ?? [];
  const lowStock = query.data?.low_stock ?? [];

  const tabs: Array<{ key: AlertTab; label: string; count: number }> = [
    { key: 'expiring', label: 'Expiring', count: expiring.length },
    { key: 'out_of_stock', label: 'Out', count: outOfStock.length },
    { key: 'low_stock', label: 'Low', count: lowStock.length },
  ];

  const renderProductCard = (p: Product, tone: 'error' | 'warning') => (
    <View
      key={p.id}
      className="mb-3 rounded-2xl border border-border bg-card p-4">
      <View className="flex-row items-start justify-between gap-2">
        <View className="min-w-0 flex-1">
          <Text size="p2" numberOfLines={1} className="font-bold text-foreground">
            {p.name}
          </Text>
          <Text size="c1" variant="muted" className="mt-0.5">
            {p.barcode || 'No barcode'} • Unit: {p.unit}
          </Text>
        </View>
        <View
          className={cn(
            'rounded-full px-2.5 py-0.5',
            tone === 'error' ? 'bg-error-soft' : 'bg-warning-soft'
          )}>
          <Text
            size="c1"
            className={cn('font-bold', tone === 'error' ? 'text-error-dark' : 'text-warning-dark')}
            style={{ fontVariant: ['tabular-nums'] }}>
            {formatQty(p.stock_qty)} {p.unit}
          </Text>
        </View>
      </View>

      <View className="mt-3 flex-row gap-2">
        <Button
          variant="outline"
          label="Restock"
          className="h-11 flex-1 px-3"
          onPress={() => onRestock(p.id)}
        />
        {tone === 'warning' && (
          <Button
            variant="danger"
            label="Move to Waste"
            className="h-11 flex-1 px-3"
            onPress={() =>
              onMoveToWaste({ id: p.id, name: p.name, unitCost: p.purchase_price })
            }
          />
        )}
      </View>
    </View>
  );

  return (
    <ScreenContainer>
      <Header title="Stock Alerts" showBackButton />

      <AppContainer className="pb-2 pt-4">
        <View className="flex-row rounded-2xl border border-border bg-muted p-1">
          {tabs.map((t) => {
            const active = tab === t.key;
            return (
              <Pressable
                key={t.key}
                onPress={() => setTab(t.key)}
                className={cn(
                  'min-h-10 flex-1 flex-row items-center justify-center gap-1 rounded-xl active:opacity-80',
                  active ? 'bg-secondary' : 'bg-transparent'
                )}>
                <Text
                  size="l1"
                  className={cn(
                    active ? 'font-bold text-white' : 'font-semibold text-muted-foreground'
                  )}>
                  {t.label}
                </Text>
                <Text
                  size="c1"
                  className={cn('font-bold', active ? 'text-highlight' : 'text-muted-foreground')}
                  style={{ fontVariant: ['tabular-nums'] }}>
                  ({t.count})
                </Text>
              </Pressable>
            );
          })}
        </View>
      </AppContainer>

      <ScrollView
        contentContainerStyle={normalScrollStyle}
        refreshControl={
          <RefreshControl
            refreshing={query.isRefetching}
            onRefresh={() => query.refetch()}
            colors={[colors.primary]}
            tintColor={isDark ? colors.white : colors.primary}
          />
        }>
        <AppContainer className="pt-2">
          {query.isLoading && !query.isRefetching ? (
            <LoadingState />
          ) : query.isError ? (
            <EmptyState
              type="error"
              title="Failed to load alerts"
              description={query.error?.message || 'Retry shortly.'}
              actionLabel="Retry"
              onAction={() => query.refetch()}
            />
          ) : tab === 'expiring' ? (
            expiring.length === 0 ? (
              <EmptyState
                icon="time-outline"
                title="No expiring batches"
                description="All batches have safe shelf life."
                className="mt-2"
              />
            ) : (
              expiring.map((row, idx) => (
                <View
                  key={String(row.batch_id ?? row.id ?? idx)}
                  className="mb-3 rounded-2xl border border-border bg-card p-4">
                  <Text size="p2" className="font-bold text-foreground">
                    {String(row.product_name ?? 'Batch Item')}
                  </Text>
                  <Text size="c1" variant="muted" className="mt-0.5">
                    Batch: {String(row.batch_number ?? '—')} • Expiry: {String(row.expiry_date ?? '—')}
                  </Text>
                  <View className="mt-3 flex-row gap-2">
                    <Button
                      variant="danger"
                      label="Move to Waste"
                      className="h-11 flex-1 px-3"
                      onPress={() =>
                        onMoveToWaste({
                          id: String(row.product_id ?? ''),
                          name: String(row.product_name ?? 'Batch Item'),
                          unitCost: String(row.purchase_price ?? '0.00'),
                        })
                      }
                    />
                  </View>
                </View>
              ))
            )
          ) : tab === 'out_of_stock' ? (
            outOfStock.length === 0 ? (
              <EmptyState
                icon="cube-outline"
                title="No out-of-stock items"
                description="Every SKU has stock available."
                className="mt-2"
              />
            ) : (
              outOfStock.map((p) => renderProductCard(p, 'error'))
            )
          ) : lowStock.length === 0 ? (
            <EmptyState
              icon="checkmark-circle-outline"
              title="Stock levels healthy"
              description="No items below low-stock threshold."
              className="mt-2"
            />
          ) : (
            lowStock.map((p) => renderProductCard(p, 'warning'))
          )}
        </AppContainer>
      </ScrollView>
    </ScreenContainer>
  );
};
