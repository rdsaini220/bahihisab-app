import React, { memo, useCallback, useMemo } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { MoneyText } from '@/components/pos/MoneyText';
import { SyncStatusPill, type SyncPillStatus } from '@/components/pos/SyncStatusPill';
import { EmptyState } from '@/components/feedback/EmptyState';
import { Text } from '@/components/ui/atoms/Text';
import { AppContainer } from '@/components/ui/templates/AppContainer';
import { ScreenContainer } from '@/components/ui/templates/ScreenContainer';
import {
  AccessDeniedState,
  PERMISSIONS,
  checkShopPermission,
  formatShopRoleLabel,
  useCan,
} from '@/core/authorization';
import { useInventoryMode } from '@/core/hooks/useInventoryMode';
import { useSafeAreaPadding } from '@/core/hooks/useSafeAreaPadding';
import { useTheme } from '@/core/hooks/useTheme';
import { useOfflineQueueStore } from '@/core/store/offlineQueue.store';
import { useShopSession } from '@/core/providers/ShopProvider';
import { useShopStore } from '@/core/store/shop.store';
import { ShopLogoAvatar } from '@/features/shop/components/ShopLogoAvatar';
import { AmbientLeafGradient } from '@/components/ui/decorations/AmbientLeafGradient';
import { runPosSync } from '@/core/sync/syncEngine';
import { useInvoices } from '@/features/billing/api/useBillingApi';
import { useSalesSummary } from '@/features/reports/api/useReportsApi';
import { useInventoryAlerts } from '@/features/inventory/api/useInventoryApi';
import type { Invoice } from '@/types/pos';
import { cn } from '@/utils/cn';

export type HomeQuickAction =
  | 'ocr'
  | 'add_product'
  | 'estimate'
  | 'expense'
  | 'galla'
  | 'reports'
  | 'alerts'
  | 'notifications'
  | 'waste'
  | 'designer';

interface HomeDashboardScreenProps {
  onScanPress: () => void;
  onQuickAction: (action: HomeQuickAction) => void;
  onInvoicePress: (invoiceId: string) => void;
  onViewAllInvoices: () => void;
}

const RecentBillRow = memo<{ invoice: Invoice; onPress: (id: string) => void }>(
  ({ invoice, onPress }) => (
    <Pressable
      onPress={() => onPress(invoice.id)}
      className="mb-2.5 min-h-14 flex-row items-center justify-between rounded-xl border border-border bg-card px-3.5 py-3 active:opacity-75">
      <View className="min-w-0 flex-1 pr-3">
        <Text size="p2" numberOfLines={1} className="font-bold text-foreground">
          {invoice.customer_name || 'Walk-in'}
        </Text>
        <Text size="c1" variant="muted" numberOfLines={1} className="mt-0.5 capitalize">
          {invoice.invoice_number}
          {invoice.vehicle_number ? ` • ${invoice.vehicle_number}` : ''}
          {(invoice.items?.length ?? 0) > 0 ? ` • ${invoice.items?.length} item(s)` : ''}
          {` • ${invoice.payment_status}`}
        </Text>
      </View>
      <View className="flex-row items-center gap-2">
        <View
          className={cn(
            'rounded-full px-2.5 py-0.5',
            invoice.payment_status === 'paid'
              ? 'bg-emerald-soft'
              : invoice.payment_mode === 'udhar' || invoice.payment_status === 'partial'
                ? 'bg-warning-soft'
                : 'border border-border/70 bg-muted'
          )}>
          <Text
            size="c1"
            className={cn(
              'font-bold uppercase',
              invoice.payment_status === 'paid'
                ? 'text-primary'
                : invoice.payment_mode === 'udhar' || invoice.payment_status === 'partial'
                  ? 'text-warning-dark'
                  : 'text-muted-foreground'
            )}>
            {invoice.payment_mode === 'upi' && invoice.payment_status === 'paid'
              ? 'UPI Paid'
              : invoice.payment_mode}
          </Text>
        </View>
        <MoneyText amount={invoice.total_amount} size="p2" className="font-bold text-foreground" />
      </View>
    </Pressable>
  )
);

RecentBillRow.displayName = 'RecentBillRow';

const QUICK_ACTIONS: Array<{
  key: HomeQuickAction;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  tintClass: string;
  iconColorKey: 'primary' | 'infoDark' | 'errorDark' | 'warningDark';
  permission: (typeof PERMISSIONS)[keyof typeof PERMISSIONS];
  rolesWithoutReports?: boolean;
}> = [
  { key: 'ocr', label: 'Purchase OCR', icon: 'scan-outline', tintClass: 'bg-emerald-soft', iconColorKey: 'primary', permission: PERMISSIONS.SCAN_PURCHASE, rolesWithoutReports: true },
  { key: 'add_product', label: 'Add Product', icon: 'add-circle-outline', tintClass: 'bg-emerald-soft', iconColorKey: 'primary', permission: PERMISSIONS.MANAGE_STOCK, rolesWithoutReports: true },
  { key: 'waste', label: 'Waste Entry', icon: 'trash-outline', tintClass: 'bg-error-soft', iconColorKey: 'errorDark', permission: PERMISSIONS.LOG_WASTE, rolesWithoutReports: true },
  { key: 'alerts', label: 'Stock Alerts', icon: 'alert-circle-outline', tintClass: 'bg-warning-soft', iconColorKey: 'warningDark', permission: PERMISSIONS.VIEW_STOCK, rolesWithoutReports: true },
  { key: 'estimate', label: 'Kaccha Bill', icon: 'document-text-outline', tintClass: 'bg-info-soft', iconColorKey: 'infoDark', permission: PERMISSIONS.CREATE_BILL },
  { key: 'expense', label: 'Add Expense', icon: 'receipt-outline', tintClass: 'bg-error-soft', iconColorKey: 'errorDark', permission: PERMISSIONS.LOG_WASTE },
  { key: 'galla', label: 'Galla Match', icon: 'wallet-outline', tintClass: 'bg-warning-soft', iconColorKey: 'warningDark', permission: PERMISSIONS.CREATE_BILL },
  { key: 'reports', label: 'Reports', icon: 'bar-chart-outline', tintClass: 'bg-emerald-soft', iconColorKey: 'primary', permission: PERMISSIONS.VIEW_REPORTS },
];

export const HomeDashboardScreen: React.FC<HomeDashboardScreenProps> = ({
  onScanPress,
  onQuickAction,
  onInvoicePress,
  onViewAllInvoices,
}) => {
  const { colors, isDark } = useTheme();
  const { tabScrollStyle } = useSafeAreaPadding();
  const { t } = useTranslation();
  const activeShop = useShopStore((s) => s.activeShop);
  const role = useShopStore((s) => s.activeShopRole);
  const permissions = useShopStore((s) => s.permissions);
  const { openSwitcher, shops } = useShopSession();

  const canViewReports = useCan(PERMISSIONS.VIEW_REPORTS);
  const canViewStock = useCan(PERMISSIONS.VIEW_STOCK);
  const canCreateBill = useCan(PERMISSIONS.CREATE_BILL);
  const canScanPurchase = useCan(PERMISSIONS.SCAN_PURCHASE);
  const { isBillingOnly } = useInventoryMode();

  const visibleQuickActions = useMemo(() => {
    const allowed = QUICK_ACTIONS.filter((item) => {
      if (!checkShopPermission(role, permissions, item.permission)) return false;
      if (isBillingOnly && (item.key === 'ocr' || item.key === 'waste' || item.key === 'alerts')) {
        return false;
      }
      return true;
    });
    // For Owners/Managers/Accountants with Reports access keep the classic 6-tile grid (hide extra waste/alerts tiles)
    if (canViewReports) {
      return allowed.filter((item) => item.key !== 'waste' && item.key !== 'alerts');
    }
    // For Stock Manager / Cashier show their exact relevant actions (up to 6 crisp tiles)
    return allowed.slice(0, 6);
  }, [canViewReports, isBillingOnly, permissions, role]);

  const isSyncing = useOfflineQueueStore((s) => s.isSyncing);
  const pendingCount = useOfflineQueueStore((s) => s.getPendingCount(activeShop?.id));

  const summaryQuery = useSalesSummary('today', canViewReports);
  const alertsQuery = useInventoryAlerts(canViewStock && !isBillingOnly);
  const recentQuery = useInvoices({ doc_type: 'bill', limit: 5 }, canCreateBill);

  const syncStatus: SyncPillStatus = isSyncing
    ? 'syncing'
    : pendingCount > 0
      ? 'pending'
      : 'synced';

  const handleRefresh = useCallback(async () => {
    await runPosSync();
    await Promise.all([
      canViewReports ? summaryQuery.refetch() : Promise.resolve(),
      canViewStock && !isBillingOnly ? alertsQuery.refetch() : Promise.resolve(),
      canCreateBill ? recentQuery.refetch() : Promise.resolve(),
    ]);
  }, [alertsQuery, canCreateBill, canViewReports, canViewStock, isBillingOnly, recentQuery, summaryQuery]);

  const expiringCount =
    alertsQuery.data?.expiring?.length ?? alertsQuery.data?.expiring_soon?.length ?? 0;
  const lowStockCount = alertsQuery.data?.low_stock?.length ?? 0;
  const outOfStockCount = alertsQuery.data?.out_of_stock?.length ?? 0;
  const recentInvoices = recentQuery.data?.items ?? [];
  const stockAttentionItems = useMemo(() => {
    const out = (alertsQuery.data?.out_of_stock ?? []).slice(0, 3).map((p) => ({
      id: `out-${p.product_id || p.id || p.name}`,
      name: p.name,
      meta: `Out of stock • 0 ${p.unit}`,
      badge: 'OUT',
      tone: 'error' as const,
    }));
    const low = (alertsQuery.data?.low_stock ?? []).slice(0, 4).map((p) => ({
      id: `low-${p.product_id || p.id || p.name}`,
      name: p.name,
      meta: `Left: ${p.stock_qty} ${p.unit} (min ${p.low_stock_threshold})`,
      badge: 'LOW',
      tone: 'warning' as const,
    }));
    return [...out, ...low].slice(0, 5);
  }, [alertsQuery.data?.low_stock, alertsQuery.data?.out_of_stock]);

  const todayLabel = useMemo(() => {
    try {
      return new Date().toLocaleDateString('en-IN', {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
      });
    } catch {
      return 'Today';
    }
  }, []);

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
        <AppContainer className="gap-4 pt-3">
          {/* Header — Tappable Store Logo + Shop Name Switcher + Vertical Pill + Sync */}
          <View className="flex-row items-center justify-between gap-2">
            <Pressable
              onPress={openSwitcher}
              hitSlop={4}
              accessibilityRole="button"
              accessibilityLabel="Switch or manage shops"
              className="min-w-0 flex-1 flex-row items-center gap-2.5 active:opacity-75">
              <ShopLogoAvatar
                name={activeShop?.name ?? 'My Shop'}
                logoUrl={activeShop?.logo_url}
                size={40}
              />
              <View className="min-w-0 flex-1">
                <View className="flex-row items-center gap-1">
                  <Text size="s2" numberOfLines={1} className="shrink font-bold text-foreground">
                    {activeShop?.name ?? 'My Shop'}
                  </Text>
                  <Ionicons name="chevron-down" size={16} color={colors.mutedForeground} />
                </View>
                <View className="mt-0.5 flex-row items-center gap-1.5">
                  <View className="rounded-full bg-emerald-soft px-2 py-0.5">
                    <Text size="c1" className="font-semibold capitalize text-primary">
                      {activeShop?.business_type ?? 'general'}
                    </Text>
                  </View>
                  {shops.length > 1 ? (
                    <Text size="c1" variant="muted">
                      {shops.length} shops
                    </Text>
                  ) : null}
                </View>
              </View>
            </Pressable>

            <View className="flex-row items-center gap-2">
              <SyncStatusPill status={syncStatus} pendingCount={pendingCount} onPress={handleRefresh} />
              <Pressable
                onPress={() => onQuickAction('notifications')}
                hitSlop={6}
                className="h-10 w-10 items-center justify-center rounded-full border border-border bg-muted active:opacity-70"
                accessibilityLabel="Notifications">
                <Ionicons name="notifications-outline" size={20} color={colors.foreground} />
              </Pressable>
            </View>
          </View>

          {/* Hero Sales Summary Card (hidden financial numbers for staff without can_view_reports) */}
          {canViewReports ? (
          <View className="relative overflow-hidden rounded-2xl border border-secondary bg-secondary p-4">
            <AmbientLeafGradient variant="forest" />

            <View className="flex-row items-center justify-between">
              <View className="flex-row items-center gap-2">
                <View className="h-7 w-7 items-center justify-center rounded-full bg-white/10">
                  <Ionicons name="trending-up-outline" size={15} color={colors.highlight} />
                </View>
                <Text size="c1" className="font-semibold text-white/80">
                  {t('home.todaysSales')}
                </Text>
              </View>

              <View className="rounded-full border border-white/15 bg-white/10 px-2.5 py-0.5">
                <Text size="c1" className="font-bold text-highlight">
                  {todayLabel}
                </Text>
              </View>
            </View>

            <MoneyText
              amount={summaryQuery.data?.net_sales ?? '0.00'}
              size="h1"
              className="mt-2 font-bold tracking-tight text-white"
            />

            {/* Compact single-row Bills | UPI | Cash strip with crisp 1px hairline dividers */}
            <View
              className="mt-3.5 flex-row items-center pt-3"
              style={{ borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: 'rgba(255,255,255,0.22)' }}>
              <View className="flex-1 flex-row items-center gap-1">
                <Text size="c1" className="text-white/75">
                  {t('home.billsLabel')}:
                </Text>
                <Text
                  size="c1"
                  className="font-bold text-highlight"
                  style={{ fontVariant: ['tabular-nums'] }}>
                  {summaryQuery.data?.bill_count ?? 0}
                </Text>
              </View>
              <View className="mx-2 h-3.5" style={{ width: StyleSheet.hairlineWidth, backgroundColor: 'rgba(255,255,255,0.22)' }} />
              <View className="flex-1 flex-row items-center justify-center gap-1">
                <Text size="c1" className="text-white/75">
                  {t('home.upiLabel')}:
                </Text>
                <MoneyText
                  amount={summaryQuery.data?.payment_mode_split?.upi ?? '0.00'}
                  size="c1"
                  decimals={0}
                  className="font-bold text-highlight"
                />
              </View>
              <View className="mx-2 h-3.5" style={{ width: StyleSheet.hairlineWidth, backgroundColor: 'rgba(255,255,255,0.22)' }} />
              <View className="flex-1 flex-row items-center justify-end gap-1">
                <Text size="c1" className="text-white/75">
                  {t('home.cashLabel')}:
                </Text>
                <MoneyText
                  amount={summaryQuery.data?.payment_mode_split?.cash ?? '0.00'}
                  size="c1"
                  decimals={0}
                  className="font-bold text-white"
                />
              </View>
            </View>
          </View>
          ) : canViewStock && !isBillingOnly ? (
            <View className="relative overflow-hidden rounded-2xl border border-secondary bg-secondary p-4">
              <AmbientLeafGradient variant="forest" />
              <View className="flex-row items-center justify-between">
                <View className="flex-row items-center gap-2">
                  <View className="h-7 w-7 items-center justify-center rounded-full bg-white/10">
                    <Ionicons name="cube-outline" size={15} color={colors.highlight} />
                  </View>
                  <Text size="c1" className="font-semibold text-white/80">
                    Stock Overview
                  </Text>
                </View>
                <View className="rounded-full border border-white/15 bg-white/10 px-2.5 py-0.5">
                  <Text size="c1" className="font-bold text-highlight">
                    {formatShopRoleLabel(role)}
                  </Text>
                </View>
              </View>

              <Text size="h3" className="mt-2 font-bold text-white">
                {outOfStockCount + lowStockCount + expiringCount > 0
                  ? `${outOfStockCount + lowStockCount + expiringCount} Items Need Attention`
                  : 'All Stock Healthy'}
              </Text>

              <View
                className="mt-3.5 flex-row items-center pt-3"
                style={{ borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: 'rgba(255,255,255,0.22)' }}>
                <View className="flex-1 flex-row items-center gap-1">
                  <Text size="c1" className="text-white/75">
                    Out:
                  </Text>
                  <Text size="c1" className="font-bold text-white" style={{ fontVariant: ['tabular-nums'] }}>
                    {outOfStockCount}
                  </Text>
                </View>
                <View className="mx-2 h-3.5" style={{ width: StyleSheet.hairlineWidth, backgroundColor: 'rgba(255,255,255,0.22)' }} />
                <View className="flex-1 flex-row items-center justify-center gap-1">
                  <Text size="c1" className="text-white/75">
                    Low:
                  </Text>
                  <Text size="c1" className="font-bold text-highlight" style={{ fontVariant: ['tabular-nums'] }}>
                    {lowStockCount}
                  </Text>
                </View>
                <View className="mx-2 h-3.5" style={{ width: StyleSheet.hairlineWidth, backgroundColor: 'rgba(255,255,255,0.22)' }} />
                <View className="flex-1 flex-row items-center justify-end gap-1">
                  <Text size="c1" className="text-white/75">
                    Expiring:
                  </Text>
                  <Text size="c1" className="font-bold text-white" style={{ fontVariant: ['tabular-nums'] }}>
                    {expiringCount}
                  </Text>
                </View>
              </View>
            </View>
          ) : (
            <View className="relative overflow-hidden rounded-2xl border border-secondary bg-secondary p-4">
              <AmbientLeafGradient variant="forest" />
              <View className="flex-row items-center justify-between">
                <View className="flex-1 pr-3">
                  <Text size="c1" className="font-semibold text-white/80">
                    {todayLabel}
                  </Text>
                  <Text size="s1" className="mt-1 font-bold text-white">
                    {activeShop?.name ?? 'My Shop'}
                  </Text>
                  <Text size="c1" className="mt-0.5 text-white/75">
                    Role: {formatShopRoleLabel(role)}
                  </Text>
                </View>
                <View className="h-11 w-11 items-center justify-center rounded-2xl bg-white/10">
                  <Ionicons name="shield-checkmark-outline" size={22} color={colors.highlight} />
                </View>
              </View>
            </View>
          )}

          {/* Alert Strip (Hidden in Billing Only mode) */}
          {!isBillingOnly && (expiringCount > 0 || lowStockCount > 0) && (
            <View className="flex-row flex-wrap gap-2">
              {expiringCount > 0 && (
                <Pressable
                  onPress={() => onQuickAction('alerts')}
                  className="min-h-10 flex-1 flex-row items-center justify-between rounded-xl border border-error/25 bg-error-soft px-3.5 py-2 active:opacity-75">
                  <View className="flex-row items-center gap-1.5">
                    <Ionicons name="time-outline" size={16} color={colors.errorDark} />
                    <Text size="c1" className="font-bold text-error-dark">
                      {t('home.expiringCount', { count: expiringCount })}
                    </Text>
                  </View>
                  <Ionicons name="chevron-forward" size={15} color={colors.errorDark} />
                </Pressable>
              )}
              {lowStockCount > 0 && (
                <Pressable
                  onPress={() => onQuickAction('alerts')}
                  className="min-h-10 flex-1 flex-row items-center justify-between rounded-xl border border-warning/40 bg-warning-soft px-3.5 py-2 active:opacity-75">
                  <View className="flex-row items-center gap-1.5">
                    <Ionicons name="alert-circle-outline" size={16} color={colors.warningDark} />
                    <Text size="c1" className="font-bold text-warning-dark">
                      {t('home.lowStockCount', { count: lowStockCount })}
                    </Text>
                  </View>
                  <Ionicons name="chevron-forward" size={15} color={colors.warningDark} />
                </Pressable>
              )}
            </View>
          )}

          {/* Full-width 56px Primary #A3E635 CTA tailored to the active role */}
          {canCreateBill ? (
            <Pressable
              onPress={onScanPress}
              className="min-h-14 flex-row items-center justify-center gap-2.5 rounded-2xl bg-highlight px-5 active:opacity-80">
              <Ionicons name="scan-outline" size={22} color={colors.highlightForeground} />
              <Text size="p1" className="font-bold text-highlight-foreground">
                {t('home.scanAndBill')}
              </Text>
            </Pressable>
          ) : canScanPurchase && !isBillingOnly ? (
            <Pressable
              onPress={() => onQuickAction('ocr')}
              className="min-h-14 flex-row items-center justify-center gap-2.5 rounded-2xl bg-highlight px-5 active:opacity-80">
              <Ionicons name="document-text-outline" size={22} color={colors.highlightForeground} />
              <Text size="p1" className="font-bold text-highlight-foreground">
                Scan Purchase Bill (OCR)
              </Text>
            </Pressable>
          ) : canViewStock && !isBillingOnly ? (
            <Pressable
              onPress={() => onQuickAction('alerts')}
              className="min-h-14 flex-row items-center justify-center gap-2.5 rounded-2xl bg-highlight px-5 active:opacity-80">
              <Ionicons name="cube-outline" size={22} color={colors.highlightForeground} />
              <Text size="p1" className="font-bold text-highlight-foreground">
                View Stock Alerts
              </Text>
            </Pressable>
          ) : null}

          {/* 2-Column Quick Actions Grid (only permitted actions shown) */}
          {visibleQuickActions.length > 0 ? (
            <View>
              <Text size="s2" className="mb-2.5 font-bold text-foreground">
                {t('home.quickActions')}
              </Text>
              <View className="flex-row flex-wrap gap-2.5">
                {visibleQuickActions.map((item) => (
                  <Pressable
                    key={item.key}
                    onPress={() => onQuickAction(item.key)}
                    className="min-h-16 w-[48%] flex-grow flex-row items-center gap-3 rounded-xl border border-border bg-card px-3 py-3 active:opacity-75">
                    <View
                      className={cn(
                        'h-9 w-9 shrink-0 items-center justify-center rounded-lg',
                        item.tintClass
                      )}>
                      <Ionicons name={item.icon} size={18} color={colors[item.iconColorKey]} />
                    </View>
                    <Text
                      size="c1"
                      numberOfLines={1}
                      className="flex-1 font-bold text-foreground">
                      {t(`home.actions.${item.key}`, { defaultValue: item.label })}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>
          ) : null}

          {/* Recent Bills (for billing roles) OR Action-Needed Stock preview (for Stock Manager) */}
          {canCreateBill ? (
            <View>
              <View className="mb-3 flex-row items-center justify-between">
                <Text size="s2" className="font-bold text-foreground">
                  {t('home.recentBills')}
                </Text>
                <Pressable onPress={onViewAllInvoices} hitSlop={8} className="active:opacity-70">
                  <Text size="l1" variant="primary" className="font-semibold">
                    {t('home.viewAll')}
                  </Text>
                </Pressable>
              </View>

              {recentQuery.isLoading ? (
                <View className="items-center rounded-2xl border border-border bg-card py-6">
                  <Text size="c1" variant="muted">
                    {t('common.loading')}
                  </Text>
                </View>
              ) : recentInvoices.length === 0 ? (
                <EmptyState
                  icon="receipt-outline"
                  title={t('home.noBillsTitle')}
                  description={t('home.noBillsDesc')}
                  compact
                />
              ) : (
                recentInvoices.map((inv) => (
                  <RecentBillRow key={inv.id} invoice={inv} onPress={onInvoicePress} />
                ))
              )}
            </View>
          ) : canViewStock && !isBillingOnly ? (
            <View>
              <View className="mb-3 flex-row items-center justify-between">
                <Text size="s2" className="font-bold text-foreground">
                  Stock Attention Needed
                </Text>
                <Pressable onPress={() => onQuickAction('alerts')} hitSlop={8} className="active:opacity-70">
                  <Text size="l1" variant="primary" className="font-semibold">
                    {t('home.viewAll')}
                  </Text>
                </Pressable>
              </View>
              {stockAttentionItems.length === 0 ? (
                <EmptyState
                  icon="checkmark-circle-outline"
                  title="Sab stock healthy hai"
                  description="Abhi koi item low stock ya out of stock nahi hai."
                  compact
                />
              ) : (
                stockAttentionItems.map((it) => (
                  <Pressable
                    key={it.id}
                    onPress={() => onQuickAction('alerts')}
                    className="mb-2.5 flex-row items-center justify-between rounded-xl border border-border bg-card px-3.5 py-3 active:opacity-75">
                    <View className="min-w-0 flex-1 pr-3">
                      <Text size="p2" numberOfLines={1} className="font-bold text-foreground">
                        {it.name}
                      </Text>
                      <Text size="c1" variant="muted" numberOfLines={1} className="mt-0.5">
                        {it.meta}
                      </Text>
                    </View>
                    <View
                      className={cn(
                        'rounded-full px-2.5 py-0.5',
                        it.tone === 'error' ? 'bg-error-soft' : 'bg-warning-soft'
                      )}>
                      <Text
                        size="c1"
                        className={cn(
                          'font-bold',
                          it.tone === 'error' ? 'text-error-dark dark:text-error' : 'text-warning-dark dark:text-warning'
                        )}>
                        {it.badge}
                      </Text>
                    </View>
                  </Pressable>
                ))
              )}
            </View>
          ) : visibleQuickActions.length === 0 ? (
            <AccessDeniedState
              title={
                isBillingOnly
                  ? t('inventoryMode.billingOnlyRoleTitle')
                  : t('authorization.defaultTitle')
              }
              description={
                isBillingOnly
                  ? t('inventoryMode.billingOnlyRoleDesc')
                  : t('authorization.defaultMessage')
              }
              compact
            />
          ) : null}
        </AppContainer>
      </ScrollView>
    </ScreenContainer>
  );
};
