import React, { memo, useCallback, useMemo } from 'react';
import { Pressable, RefreshControl, ScrollView, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { BrandLogo } from '@/components/pos/BrandLogo';
import { MoneyText } from '@/components/pos/MoneyText';
import { SyncStatusPill, type SyncPillStatus } from '@/components/pos/SyncStatusPill';
import { EmptyState } from '@/components/feedback/EmptyState';
import { Text } from '@/components/ui/atoms/Text';
import { AppContainer } from '@/components/ui/templates/AppContainer';
import { ScreenContainer } from '@/components/ui/templates/ScreenContainer';
import { useSafeAreaPadding } from '@/core/hooks/useSafeAreaPadding';
import { useTheme } from '@/core/hooks/useTheme';
import { getMessages } from '@/core/i18n/messages';
import { useOfflineQueueStore } from '@/core/store/offlineQueue.store';
import { useShopStore } from '@/core/store/shop.store';
import { runPosSync } from '@/core/sync/syncEngine';
import { useInvoices, useSalesSummary } from '@/features/pos/api/useBillingApi';
import { useInventoryAlerts } from '@/features/pos/api/useProductsApi';
import type { Invoice } from '@/types/pos';
import { cn } from '@/utils/cn';

interface HomeDashboardScreenProps {
  onScanPress: () => void;
  onQuickAction: (action: 'ocr' | 'add_product' | 'alerts' | 'waste' | 'reports' | 'designer') => void;
  onInvoicePress: (invoiceId: string) => void;
  onViewAllInvoices: () => void;
}

const RecentBillRow = memo<{ invoice: Invoice; onPress: (id: string) => void }>(
  ({ invoice, onPress }) => (
    <Pressable
      onPress={() => onPress(invoice.id)}
      className="mb-2.5 flex-row items-center justify-between rounded-2xl border border-border/60 bg-card p-3.5 active:opacity-70">
      <View className="flex-1 pr-3">
        <Text
          size="p2"
          className="font-semibold text-foreground"
          style={{ fontVariant: ['tabular-nums'] }}>
          {invoice.invoice_number}
        </Text>
        <Text size="c1" variant="muted" className="mt-0.5 capitalize">
          {invoice.payment_mode} • {invoice.payment_status}
        </Text>
      </View>
      <MoneyText amount={invoice.total_amount} size="p2" className="font-bold text-foreground" />
    </Pressable>
  )
);

const QUICK_ACTIONS: Array<{
  key: 'ocr' | 'add_product' | 'alerts' | 'waste' | 'reports' | 'designer';
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
}> = [
  { key: 'ocr', label: 'Purchase Scan', icon: 'document-text-outline' },
  { key: 'add_product', label: 'Add Product', icon: 'add-circle-outline' },
  { key: 'alerts', label: 'Stock Alerts', icon: 'alert-circle-outline' },
  { key: 'waste', label: 'Waste Log', icon: 'trash-outline' },
  { key: 'reports', label: 'Reports', icon: 'bar-chart-outline' },
  { key: 'designer', label: 'Design Bill', icon: 'color-palette-outline' },
];

export const HomeDashboardScreen: React.FC<HomeDashboardScreenProps> = ({
  onScanPress,
  onQuickAction,
  onInvoicePress,
  onViewAllInvoices,
}) => {
  const { colors, isDark } = useTheme();
  const { tabScrollStyle } = useSafeAreaPadding();
  const activeShop = useShopStore((s) => s.activeShop);
  const locale = useShopStore((s) => s.locale);
  const t = useMemo(() => getMessages(locale), [locale]);

  const isSyncing = useOfflineQueueStore((s) => s.isSyncing);
  const pendingCount = useOfflineQueueStore((s) => s.getPendingCount(activeShop?.id));

  const summaryQuery = useSalesSummary('today');
  const alertsQuery = useInventoryAlerts();
  const recentQuery = useInvoices({ limit: 5 });

  const syncStatus: SyncPillStatus = isSyncing
    ? 'syncing'
    : pendingCount > 0
      ? 'pending'
      : 'synced';

  const handleRefresh = useCallback(async () => {
    await runPosSync();
    await Promise.all([summaryQuery.refetch(), alertsQuery.refetch(), recentQuery.refetch()]);
  }, [alertsQuery, recentQuery, summaryQuery]);

  const expiringCount = alertsQuery.data?.expiring_soon?.length ?? 0;
  const lowStockCount = alertsQuery.data?.low_stock?.length ?? 0;
  const recentInvoices = recentQuery.data?.items ?? [];

  return (
    <ScreenContainer includeSafeArea>
      <ScrollView
        contentContainerStyle={tabScrollStyle}
        refreshControl={
          <RefreshControl
            refreshing={summaryQuery.isRefetching || isSyncing}
            onRefresh={handleRefresh}
            colors={[colors.primary]}
            tintColor={isDark ? colors.white : colors.primary}
          />
        }>
        <AppContainer className="gap-5 pt-2">
          {/* Header */}
          <View className="flex-row items-center justify-between gap-3">
            <View className="min-w-0 flex-1">
              <BrandLogo size="s1" />
              <Text size="c1" variant="muted" numberOfLines={1} className="mt-0.5 capitalize">
                {activeShop?.name ?? 'My Shop'} • {activeShop?.business_type ?? 'general'}
              </Text>
            </View>
            <SyncStatusPill status={syncStatus} pendingCount={pendingCount} onPress={handleRefresh} />
          </View>

          {/* Hero Sales Card */}
          <View className="rounded-3xl bg-secondary p-5">
            <Text size="l1" className="font-medium text-white/80">
              {t.home.todaysSales}
            </Text>
            <MoneyText
              amount={summaryQuery.data?.net_sales ?? '0.00'}
              size="h2"
              className="mt-1 font-bold text-white"
            />

            <View className="mt-4 flex-row gap-3">
              <View className="flex-1 rounded-2xl bg-white/10 p-3">
                <Text size="c1" className="text-white/75">
                  Bills
                </Text>
                <Text
                  size="s2"
                  className="mt-0.5 font-bold text-white"
                  style={{ fontVariant: ['tabular-nums'] }}>
                  {summaryQuery.data?.bill_count ?? 0}
                </Text>
              </View>
              <View className="flex-1 rounded-2xl bg-white/10 p-3">
                <Text size="c1" className="text-white/75">
                  UPI
                </Text>
                <MoneyText
                  amount={summaryQuery.data?.payment_mode_split?.upi ?? '0.00'}
                  size="b1"
                  decimals={0}
                  className="mt-0.5 font-bold text-white"
                />
              </View>
              <View className="flex-1 rounded-2xl bg-white/10 p-3">
                <Text size="c1" className="text-white/75">
                  Cash
                </Text>
                <MoneyText
                  amount={summaryQuery.data?.payment_mode_split?.cash ?? '0.00'}
                  size="b1"
                  decimals={0}
                  className="mt-0.5 font-bold text-white"
                />
              </View>
            </View>

            {(expiringCount > 0 || lowStockCount > 0) && (
              <View className="mt-3 flex-row flex-wrap gap-2">
                {expiringCount > 0 && (
                  <Pressable
                    onPress={() => onQuickAction('alerts')}
                    className="rounded-full bg-warning-soft px-3 py-1 active:opacity-70">
                    <Text size="c1" className="font-semibold text-white">
                      {expiringCount} Expiring Soon
                    </Text>
                  </Pressable>
                )}
                {lowStockCount > 0 && (
                  <Pressable
                    onPress={() => onQuickAction('alerts')}
                    className="rounded-full bg-error-soft px-3 py-1 active:opacity-70">
                    <Text size="c1" className="font-semibold text-white">
                      {lowStockCount} Low Stock
                    </Text>
                  </Pressable>
                )}
              </View>
            )}

            <Pressable
              onPress={onScanPress}
              className="mt-4 min-h-12 flex-row items-center justify-center gap-2 rounded-2xl bg-highlight px-5 py-3.5 active:opacity-80">
              <Ionicons name="barcode-outline" size={20} color={colors.highlightForeground} />
              <Text size="p1" className="font-bold text-highlight-foreground">
                {t.home.scanAndBill}
              </Text>
            </Pressable>
          </View>

          {/* Quick Actions Grid */}
          <View>
            <Text size="s2" className="mb-3 font-bold text-foreground">
              {t.home.quickActions}
            </Text>
            <View className="flex-row flex-wrap gap-3">
              {QUICK_ACTIONS.map((item) => (
                <Pressable
                  key={item.key}
                  onPress={() => onQuickAction(item.key)}
                  className={cn(
                    'min-h-20 w-[30%] flex-grow items-center justify-center rounded-2xl border border-border/60 bg-card p-3 active:opacity-70'
                  )}>
                  <Ionicons name={item.icon} size={22} color={colors.primary} />
                  <Text size="c1" className="mt-2 text-center font-semibold text-foreground">
                    {item.label}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>

          {/* Recent Bills */}
          <View>
            <View className="mb-3 flex-row items-center justify-between">
              <Text size="s2" className="font-bold text-foreground">
                {t.home.recentBills}
              </Text>
              <Pressable onPress={onViewAllInvoices} hitSlop={8} className="active:opacity-70">
                <Text size="l1" variant="primary" className="font-semibold">
                  {t.home.viewAll}
                </Text>
              </Pressable>
            </View>

            {recentInvoices.length === 0 ? (
              <EmptyState
                title="No bills yet"
                description="Scan a barcode or tap Quick Add to create your first bill."
              />
            ) : (
              recentInvoices.map((inv) => (
                <RecentBillRow key={inv.id} invoice={inv} onPress={onInvoicePress} />
              ))
            )}
          </View>
        </AppContainer>
      </ScrollView>
    </ScreenContainer>
  );
};
