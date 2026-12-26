import React, { useEffect, useRef, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { EmptyState } from '@/components/feedback/EmptyState';
import { LoadingState } from '@/components/feedback/LoadingState';
import { Text } from '@/components/ui/atoms/Text';
import { Header } from '@/components/ui/organisms/Header';
import { AppContainer } from '@/components/ui/templates/AppContainer';
import { ScreenContainer } from '@/components/ui/templates/ScreenContainer';
import { useSafeAreaPadding } from '@/core/hooks/useSafeAreaPadding';
import { useTheme } from '@/core/hooks/useTheme';
import {
  useInventoryAlerts,
  type InventoryAlertProduct,
} from '@/features/inventory/api/useInventoryApi';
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
  const { t } = useTranslation();
  const { colors, isDark } = useTheme();
  const { normalScrollStyle } = useSafeAreaPadding();
  const [tab, setTab] = useState<AlertTab>('expiring');
  const didAutoSelectTab = useRef(false);
  const query = useInventoryAlerts();

  const expiring = query.data?.expiring ?? query.data?.expiring_soon ?? [];
  const outOfStock = query.data?.out_of_stock ?? [];
  const lowStock = query.data?.low_stock ?? [];

  // Open on the first non-empty alert tab once data arrives
  useEffect(() => {
    if (didAutoSelectTab.current || !query.data) return;
    didAutoSelectTab.current = true;
    if (expiring.length > 0) setTab('expiring');
    else if (outOfStock.length > 0) setTab('out_of_stock');
    else if (lowStock.length > 0) setTab('low_stock');
  }, [expiring.length, lowStock.length, outOfStock.length, query.data]);

  const dividerColor = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.08)';

  const tabs: Array<{ key: AlertTab; label: string; count: number }> = [
    { key: 'expiring', label: t('stock.tabExpiring'), count: expiring.length },
    { key: 'out_of_stock', label: t('stock.tabOut'), count: outOfStock.length },
    { key: 'low_stock', label: t('stock.tabLow'), count: lowStock.length },
  ];

  const renderProductCard = (p: InventoryAlertProduct, tone: 'error' | 'warning', idx: number) => {
    const isError = tone === 'error';
    const productId = p.product_id || p.id || `alert-${tone}-${idx}`;
    return (
      <View key={productId} className="mb-2.5 rounded-2xl border border-border/80 bg-card p-3.5">
        <View className="flex-row items-center gap-3">
          <View
            className={cn(
              'h-10 w-10 shrink-0 items-center justify-center rounded-xl',
              isError ? 'bg-error-soft' : 'bg-warning-soft'
            )}>
            <Ionicons
              name={isError ? 'cube-outline' : 'alert-circle-outline'}
              size={20}
              color={isError ? colors.errorDark : colors.warningDark}
            />
          </View>

          <View className="min-w-0 flex-1">
            <Text size="p2" numberOfLines={1} className="font-bold text-foreground">
              {p.name}
            </Text>
            <Text
              size="c1"
              variant="muted"
              numberOfLines={1}
              className="mt-0.5"
              style={{ fontVariant: ['tabular-nums'] }}>
              {p.barcode || 'No barcode'}
            </Text>
          </View>

          <View
            className={cn(
              'shrink-0 rounded-full border px-2.5 py-1',
              isError
                ? 'border-error/25 bg-error-soft'
                : 'border-warning/35 bg-warning-soft'
            )}>
            <Text
              size="c1"
              className={cn('font-bold', isError ? 'text-error-dark' : 'text-warning-dark')}
              style={{ fontVariant: ['tabular-nums'] }}>
              {formatQty(p.stock_qty)} {p.unit}
            </Text>
          </View>
        </View>

        <View
          className="mt-3 flex-row gap-2 pt-2.5"
          style={{ borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: dividerColor }}>
          <Pressable
            onPress={() => onRestock(p.product_id || p.id || '')}
            className="min-h-10 flex-1 flex-row items-center justify-center gap-1.5 rounded-xl bg-secondary px-3 active:opacity-85">
            <Ionicons name="add-circle-outline" size={16} color={colors.highlight} />
            <Text size="l1" className="font-bold text-white">
              {t('stock.restock')}
            </Text>
          </Pressable>

          {!isError && (
            <Pressable
              onPress={() =>
                onMoveToWaste({
                  id: p.product_id || p.id || '',
                  name: p.name,
                  unitCost: p.purchase_price ?? '0.00',
                })
              }
              className="min-h-10 flex-row items-center justify-center gap-1.5 rounded-xl border border-error/25 bg-error-soft px-3.5 active:opacity-75">
              <Ionicons name="trash-outline" size={15} color={colors.errorDark} />
              <Text size="l1" className="font-semibold text-error-dark">
                {t('stock.wasteShort')}
              </Text>
            </Pressable>
          )}
        </View>
      </View>
    );
  };

  return (
    <ScreenContainer>
      <Header title={t('stock.title')} showBackButton />

      <AppContainer className="pb-2 pt-3">
        <View className="flex-row rounded-xl border border-border/80 bg-muted p-1">
          {tabs.map((t) => {
            const active = tab === t.key;
            return (
              <Pressable
                key={t.key}
                onPress={() => setTab(t.key)}
                className={cn(
                  'min-h-10 flex-1 flex-row items-center justify-center gap-1 rounded-lg active:opacity-80',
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
                title={t('stock.emptyExpiringTitle')}
                description={t('stock.emptyExpiringDesc')}
                className="mt-2"
              />
            ) : (
              expiring.map((row, idx) => (
                <View
                  key={String(row.batch_id ?? row.product_id ?? idx)}
                  className="mb-2.5 rounded-2xl border border-border/80 bg-card p-3.5">
                  <View className="flex-row items-center gap-3">
                    <View className="h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-error-soft">
                      <Ionicons name="time-outline" size={20} color={colors.errorDark} />
                    </View>
                    <View className="min-w-0 flex-1">
                      <Text size="p2" numberOfLines={1} className="font-bold text-foreground">
                        {String(row.product_name ?? 'Batch Item')}
                      </Text>
                      <Text size="c1" variant="muted" numberOfLines={1} className="mt-0.5">
                        Batch: {String(row.batch_number ?? '—')} • Exp: {String(row.expiry_date ?? '—')}
                      </Text>
                    </View>
                  </View>
                  <View
                    className="mt-3 flex-row justify-end pt-2.5"
                    style={{ borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: dividerColor }}>
                    <Pressable
                      onPress={() =>
                        onMoveToWaste({
                          id: String(row.product_id ?? ''),
                          name: String(row.product_name ?? 'Batch Item'),
                          unitCost: String(row.purchase_price ?? '0.00'),
                        })
                      }
                      className="min-h-10 flex-1 flex-row items-center justify-center gap-1.5 rounded-xl border border-error/25 bg-error-soft px-3 active:opacity-75">
                      <Ionicons name="trash-outline" size={15} color={colors.errorDark} />
                      <Text size="l1" className="font-semibold text-error-dark">
                        {t('stock.wasteDamage')}
                      </Text>
                    </Pressable>
                  </View>
                </View>
              ))
            )
          ) : tab === 'out_of_stock' ? (
            outOfStock.length === 0 ? (
              <EmptyState
                icon="cube-outline"
                title={t('stock.emptyOutTitle')}
                description={t('stock.emptyOutDesc')}
                className="mt-2"
              />
            ) : (
              outOfStock.map((p, idx) => renderProductCard(p, 'error', idx))
            )
          ) : lowStock.length === 0 ? (
            <EmptyState
              icon="checkmark-circle-outline"
              title={t('stock.emptyLowTitle')}
              description={t('stock.emptyLowDesc')}
              className="mt-2"
            />
          ) : (
            lowStock.map((p, idx) => renderProductCard(p, 'warning', idx))
          )}
        </AppContainer>
      </ScrollView>
    </ScreenContainer>
  );
};
