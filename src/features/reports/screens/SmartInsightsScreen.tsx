import React, { useMemo, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { EmptyState } from '@/components/feedback/EmptyState';
import { LoadingState } from '@/components/feedback/LoadingState';
import { formatQty } from '@/utils/money';
import { Text } from '@/components/ui/atoms/Text';
import { Header } from '@/components/ui/organisms/Header';
import { AppContainer } from '@/components/ui/templates/AppContainer';
import { ScreenContainer } from '@/components/ui/templates/ScreenContainer';
import { AccessDeniedState, PERMISSIONS, useCan } from '@/core/authorization';
import { useSafeAreaPadding } from '@/core/hooks/useSafeAreaPadding';
import { useTheme } from '@/core/hooks/useTheme';
import { useSmartInsights, type AgingBucketBreakdown } from '../api/useReportsApi';

interface SmartInsightsScreenProps {
  onBack: () => void;
  onOpenStockAlerts?: () => void;
}

function fmtMoney(val?: string | number | null): string {
  const n = Number(val ?? 0);
  if (!Number.isFinite(n)) return '₹0';
  const abs = Math.abs(n);
  const digits = Number.isInteger(abs) ? 0 : 2;
  return `₹${abs.toLocaleString('en-IN', { minimumFractionDigits: digits, maximumFractionDigits: 2 })}`;
}

function totalBuckets(b?: AgingBucketBreakdown): number {
  if (!b) return 0;
  return (
    Number(b.bucket_0_7 ?? 0) +
    Number(b.bucket_8_30 ?? 0) +
    Number(b.bucket_31_60 ?? 0) +
    Number(b.bucket_60_plus ?? 0)
  );
}

export const SmartInsightsScreen: React.FC<SmartInsightsScreenProps> = ({
  onBack,
  onOpenStockAlerts,
}) => {
  const { t } = useTranslation();
  const { colors, isDark } = useTheme();
  const { normalScrollStyle } = useSafeAreaPadding();
  const [agingTarget, setAgingTarget] = useState<'customers' | 'suppliers'>('customers');
  const [activeSection, setActiveSection] = useState<'overview' | 'low_demand' | 'top'>('overview');

  const canViewReports = useCan(PERMISSIONS.VIEW_REPORTS);
  const query = useSmartInsights(canViewReports);
  const data = query.data;
  const currentMonth = new Date().toLocaleDateString('en-IN', {
    month: 'short',
    year: 'numeric',
  });

  const activeBuckets =
    agingTarget === 'customers' ? data?.aging_buckets?.customers : data?.aging_buckets?.suppliers;
  const agingTotal = totalBuckets(activeBuckets);

  const stuckTotal = useMemo(
    () => (data?.low_demand ?? []).reduce((acc, item) => acc + Number(item.stuck_stock_value ?? 0), 0),
    [data?.low_demand]
  );

  const agingRows = [
    { label: '0–7 Days (Fresh)', val: Number(activeBuckets?.bucket_0_7 ?? 0), barColor: colors.primary },
    { label: '8–30 Days (Follow-up)', val: Number(activeBuckets?.bucket_8_30 ?? 0), barColor: colors.warning },
    { label: '31–60 Days (Overdue)', val: Number(activeBuckets?.bucket_31_60 ?? 0), barColor: '#F97316' },
    { label: '60+ Days (Critical)', val: Number(activeBuckets?.bucket_60_plus ?? 0), barColor: colors.error },
  ];

  if (!canViewReports) {
    return (
      <ScreenContainer>
        <Header title={t('insights.title')} onBackPress={onBack} />
        <AppContainer className="pt-6">
          <AccessDeniedState
            permission={PERMISSIONS.VIEW_REPORTS}
            actionLabel="Wapas Jayein"
            onAction={onBack}
          />
        </AppContainer>
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer>
      <Header
        title={t('insights.title')}
        onBackPress={onBack}
        rightActions={
          <View className="rounded-full bg-emerald-soft px-3 py-1">
            <Text size="c1" className="font-bold text-primary">
              {currentMonth}
            </Text>
          </View>
        }
      />
      <AppContainer className="flex-1 pt-4">

        {/* Section Tabs */}
        <View className="mb-4 flex-row gap-2">
          {(
            [
              { key: 'overview', label: t('insights.tabAging') },
              { key: 'top', label: t('insights.tabTop') },
              { key: 'low_demand', label: t('insights.tabLow') },
            ] as const
          ).map((sec) => {
            const active = activeSection === sec.key;
            return (
              <Pressable
                key={sec.key}
                onPress={() => setActiveSection(sec.key)}
                className={`rounded-full border px-4 py-1.5 ${
                  active ? 'border-secondary bg-secondary' : 'border-border bg-card'
                }`}>
                <Text
                  size="c1"
                  className={`font-bold ${active ? 'text-white' : 'text-foreground'}`}>
                  {sec.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {query.isLoading ? (
          <LoadingState title={t('loading.insights')} />
        ) : (
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={[normalScrollStyle, { gap: 16 }]}
            refreshControl={
              <RefreshControl
                refreshing={query.isRefetching}
                onRefresh={() => void query.refetch()}
                tintColor={colors.primary}
              />
            }>
            {/* Udhar Aging Card */}
            {activeSection === 'overview' && (
              <View className="rounded-2xl border border-border bg-card p-4">
                <View className="mb-3 flex-row items-center justify-between">
                  <Text size="p1" className="font-bold text-foreground">
                    {t('insights.agingTitle')}
                  </Text>
                  <Text size="c1" className="font-bold text-primary tabular-nums">
                    {fmtMoney(agingTotal)} {t('insights.total')}
                  </Text>
                </View>

                <View className="mb-3 flex-row gap-2">
                  {(['customers', 'suppliers'] as const).map((target) => {
                    const active = agingTarget === target;
                    return (
                      <Pressable
                        key={target}
                        onPress={() => setAgingTarget(target)}
                        className={`rounded-full px-3.5 py-1 ${
                          active ? 'bg-emerald-soft' : 'bg-muted'
                        }`}>
                        <Text
                          size="c1"
                          className={`font-bold capitalize ${
                            active ? 'text-primary' : 'text-muted-foreground'
                          }`}>
                          {target === 'customers' ? t('udhar.customers') : t('udhar.suppliers')}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>

                <View className="gap-3">
                  {agingRows.map((row) => {
                    const pct = agingTotal > 0 ? Math.min(100, (row.val / agingTotal) * 100) : 0;
                    return (
                      <View key={row.label}>
                        <View className="mb-1 flex-row items-center justify-between">
                          <Text size="c1" className="font-semibold text-foreground">
                            {row.label}
                          </Text>
                          <Text size="c1" className="font-bold text-foreground tabular-nums">
                            {fmtMoney(row.val)}
                          </Text>
                        </View>
                        <View className="h-2 w-full overflow-hidden rounded-full bg-muted">
                          <View
                            className="h-full rounded-full"
                            style={{ width: `${pct}%`, backgroundColor: row.barColor }}
                          />
                        </View>
                      </View>
                    );
                  })}
                </View>
              </View>
            )}

            {/* Slow Movers / Dead Stock Alert */}
            {(activeSection === 'overview' || activeSection === 'low_demand') && (
              <View
                className={`rounded-2xl border p-4 ${
                  isDark
                    ? 'border-warning/35 bg-warning-soft/15'
                    : 'border-warning/45 bg-warning-soft'
                }`}>
                <View className="flex-row items-center gap-2">
                  <Ionicons name="alert-circle-outline" size={20} color={colors.warningDark} />
                  <Text
                    size="p1"
                    className="font-bold text-warning-dark dark:text-warning">
                    {t('insights.deadStockTitle')}
                  </Text>
                </View>
                <Text size="c1" className="mt-1 text-foreground">
                  {t('insights.deadStockDesc', {
                    count: (data?.low_demand ?? []).length,
                    amount: fmtMoney(stuckTotal),
                  })}
                </Text>
                {onOpenStockAlerts && (
                  <Pressable
                    onPress={onOpenStockAlerts}
                    className="mt-3 self-start rounded-full bg-secondary px-4 py-2 active:opacity-80">
                    <Text size="c1" className="font-bold text-white">
                      {t('insights.viewAlerts')}
                    </Text>
                  </Pressable>
                )}
              </View>
            )}

            {/* Low Demand Detailed List */}
            {activeSection === 'low_demand' && (
              <View className="gap-2.5">
                {(data?.low_demand ?? []).length === 0 ? (
                  <Text size="c1" variant="muted" className="text-center">
                    {t('insights.noSlowStock')}
                  </Text>
                ) : (
                  (data?.low_demand ?? []).map((item) => (
                    <View
                      key={item.product_id}
                      className="flex-row items-center justify-between rounded-2xl border border-border bg-card p-3.5">
                      <View className="min-w-0 flex-1 pr-3">
                        <Text size="p2" numberOfLines={1} className="font-bold text-foreground">
                          {item.name}
                        </Text>
                        <Text size="c1" variant="muted" className="mt-0.5 tabular-nums">
                          {t('insights.slowMeta', {
                            sold: formatQty(item.qty_sold_30d),
                            stock: formatQty(item.stock_qty),
                          })}
                        </Text>
                      </View>
                      <Text
                        size="p2"
                        className="font-bold text-warning-dark tabular-nums dark:text-warning">
                        {fmtMoney(item.stuck_stock_value)}
                      </Text>
                    </View>
                  ))
                )}
              </View>
            )}

            {/* Top Profitable Items */}
            {(activeSection === 'overview' || activeSection === 'top') && (
              <View>
                <Text size="p1" className="mb-2.5 font-bold text-foreground">
                  {t('insights.topTitle')}
                </Text>
                {(data?.top_selling ?? []).length === 0 ? (
                  <EmptyState
                    icon="bar-chart-outline"
                    title={t('insights.noSalesTitle')}
                    description={t('insights.noSalesDesc')}
                    compact
                  />
                ) : (
                  <View className="gap-2.5">
                    {(data?.top_selling ?? []).map((item, idx) => (
                      <View
                        key={item.product_id ?? `${item.name}-${idx}`}
                        className="flex-row items-center justify-between rounded-2xl border border-border bg-card p-3.5">
                        <View className="min-w-0 flex-1 pr-3">
                          <Text size="p2" numberOfLines={1} className="font-bold text-foreground">
                            {item.name}
                          </Text>
                          <Text size="c1" variant="muted" className="mt-0.5 tabular-nums">
                            {t('insights.soldMeta', {
                              qty: formatQty(item.qty_sold),
                              margin: Number(item.margin_pct).toFixed(0),
                            })}
                          </Text>
                        </View>
                        <Text size="p2" className="font-bold text-primary tabular-nums">
                          + {fmtMoney(item.profit)}
                        </Text>
                      </View>
                    ))}
                  </View>
                )}
              </View>
            )}
          </ScrollView>
        )}
      </AppContainer>
    </ScreenContainer>
  );
};
