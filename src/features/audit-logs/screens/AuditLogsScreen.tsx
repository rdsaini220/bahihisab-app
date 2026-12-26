import React, { useMemo, useState } from 'react';
import { FlatList, Pressable, RefreshControl, ScrollView, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { EmptyState } from '@/components/feedback/EmptyState';
import { Spinner } from '@/components/ui/atoms/Spinner';
import { Text } from '@/components/ui/atoms/Text';
import { Header } from '@/components/ui/organisms/Header';
import { ScreenContainer } from '@/components/ui/templates/ScreenContainer';
import { useSafeAreaPadding } from '@/core/hooks/useSafeAreaPadding';
import { useTheme } from '@/core/hooks/useTheme';
import { useShopStore } from '@/core/store/shop.store';
import { cn } from '@/utils/cn';
import { useShopAuditLogs, type ShopAuditLogItem } from '../api/useAuditLogsApi';
import { AuditDiffSheet } from '../components/AuditDiffSheet';

const CATEGORIES = [
  { key: 'ALL', label: 'All' },
  { key: 'INVOICE', label: 'Sales' },
  { key: 'PURCHASE', label: 'Purchases' },
  { key: 'PAYMENT', label: 'Payments' },
  { key: 'STOCK', label: 'Stock' },
  { key: 'EXPENSE', label: 'Expenses' },
  { key: 'GALLA', label: 'Galla' },
  { key: 'SHOP', label: 'Shop & Design' },
];

function getCategoryMeta(
  category: string,
  action: string,
  colors: ReturnType<typeof useTheme>['colors']
): { icon: React.ComponentProps<typeof Ionicons>['name']; tint: string; bg: string } {
  if (action.includes('CANCEL') || action.includes('DELETE') || action.includes('REVERSE') || action.includes('WASTE')) {
    return { icon: 'warning-outline', tint: colors.error, bg: 'bg-error-soft' };
  }
  switch (category.toUpperCase()) {
    case 'INVOICE':
      return { icon: 'receipt-outline', tint: colors.primary, bg: 'bg-emerald-soft' };
    case 'PURCHASE':
      return { icon: 'cube-outline', tint: colors.infoDark, bg: 'bg-info-soft' };
    case 'PAYMENT':
      return { icon: 'wallet-outline', tint: colors.primary, bg: 'bg-emerald-soft' };
    case 'EXPENSE':
      return { icon: 'card-outline', tint: colors.warningDark, bg: 'bg-warning-soft' };
    case 'GALLA':
      return { icon: 'cash-outline', tint: colors.warningDark, bg: 'bg-warning-soft' };
    case 'SHOP':
      return { icon: 'storefront-outline', tint: colors.foreground, bg: 'bg-muted/60 border border-border/50' };
    default:
      return { icon: 'time-outline', tint: colors.foreground, bg: 'bg-muted/60 border border-border/50' };
  }
}

export const AuditLogsScreen: React.FC = () => {
  const { colors } = useTheme();
  const { t } = useTranslation();
  const { normalScrollStyle } = useSafeAreaPadding();
  const role = useShopStore((s) => s.activeShopRole);
  const canView = !role || ['owner', 'manager', 'accountant'].includes(role);

  const [category, setCategory] = useState('ALL');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<ShopAuditLogItem | null>(null);

  const { data, isLoading, isFetching, refetch } = useShopAuditLogs({
    category,
    search,
    limit: 60,
  });

  const items = useMemo(() => data?.items ?? [], [data?.items]);

  if (!canView) {
    return (
      <ScreenContainer>
        <Header title={t('audit.title', { defaultValue: 'Audit Log & Activity' })} showBackButton />
        <View className="flex-1 items-center justify-center px-6">
          <EmptyState
            type="error"
            title={t('audit.restrictedTitle', { defaultValue: 'Restricted Access' })}
            description={t('audit.restrictedDesc', {
              defaultValue: 'Only Owner, Manager, or Accountant can view the shop audit log.',
            })}
          />
        </View>
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer>
      <Header
        title={t('audit.title', { defaultValue: 'Audit Log & Activity' })}
        subtitle={
          data?.total !== undefined
            ? `${data.total} event${data.total === 1 ? '' : 's'}`
            : undefined
        }
        showBackButton
      />

      {/* Search + Category Chips */}
      <View className="border-b border-border/50 bg-background px-4 pb-3 pt-3">
        <View className="flex-row items-center rounded-2xl border border-border/60 bg-card px-3.5 py-2.5">
          <Ionicons name="search-outline" size={18} color={colors.mutedForeground} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder={t('audit.searchPlaceholder', {
              defaultValue: 'Search bill no., action or staff...',
            })}
            placeholderTextColor={colors.mutedForeground}
            style={{ flex: 1, marginLeft: 8, color: colors.foreground, fontSize: 14, textAlign: 'left' }}
          />
          {search ? (
            <Pressable onPress={() => setSearch('')} hitSlop={8}>
              <Ionicons name="close-circle" size={18} color={colors.mutedForeground} />
            </Pressable>
          ) : null}
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          className="mt-3"
          contentContainerStyle={{ gap: 8 }}>
          {CATEGORIES.map((cat) => {
            const active = category === cat.key;
            return (
              <Pressable
                key={cat.key}
                onPress={() => setCategory(cat.key)}
                className={cn(
                  'rounded-full border px-3.5 py-1.5 active:opacity-75',
                  active ? 'border-secondary bg-secondary' : 'border-border bg-card'
                )}>
                <Text
                  size="c1"
                  className={cn('font-bold', active ? 'text-white' : 'text-foreground')}>
                  {cat.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {isLoading ? (
        <View className="flex-1 items-center justify-center">
          <Spinner size="large" />
        </View>
      ) : (
        <FlatList
          data={items}
          keyExtractor={(item) => item.id}
          contentContainerStyle={[
            normalScrollStyle,
            { paddingHorizontal: 16, paddingTop: 12, flexGrow: 1 },
          ]}
          refreshControl={
            <RefreshControl refreshing={isFetching && !isLoading} onRefresh={() => void refetch()} />
          }
          ListEmptyComponent={
            <EmptyState
              type="empty"
              title={t('audit.emptyTitle', { defaultValue: 'No activity recorded yet' })}
              description={t('audit.emptyDesc', {
                defaultValue: 'Bills, purchases, edits, cancellations, and settings updates appear here.',
              })}
            />
          }
          renderItem={({ item }) => {
            const meta = getCategoryMeta(item.event_category, item.action, colors);
            const hasDiff = Boolean(item.before_state || item.after_state);
            const when = item.created_at
              ? new Date(item.created_at).toLocaleString('en-IN', {
                  day: '2-digit',
                  month: 'short',
                  hour: '2-digit',
                  minute: '2-digit',
                })
              : '—';

            return (
              <Pressable
                onPress={() => setSelected(item)}
                className="mb-2.5 flex-row items-center gap-3 rounded-2xl border border-border/50 bg-card p-3.5 active:opacity-80">
                <View className={cn('h-10 w-10 shrink-0 items-center justify-center rounded-xl', meta.bg)}>
                  <Ionicons name={meta.icon} size={18} color={meta.tint} />
                </View>

                <View className="min-w-0 flex-1">
                  <Text size="p2" numberOfLines={2} className="font-bold text-foreground">
                    {item.summary || item.action.replace(/_/g, ' ')}
                  </Text>
                  <Text size="c1" variant="muted" numberOfLines={1} className="mt-0.5">
                    {item.actor_name || 'Staff'} • {when}
                  </Text>
                </View>

                <View className="shrink-0 items-end gap-1">
                  {hasDiff ? (
                    <View className="rounded-md bg-muted px-2 py-0.5">
                      <Text size="c1" variant="muted" className="text-[10px] font-bold uppercase">
                        Diff
                      </Text>
                    </View>
                  ) : null}
                  <Ionicons name="chevron-forward" size={16} color={colors.mutedForeground} />
                </View>
              </Pressable>
            );
          }}
        />
      )}

      <AuditDiffSheet item={selected} onClose={() => setSelected(null)} />
    </ScreenContainer>
  );
};
