import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { EmptyState } from '@/components/feedback/EmptyState';
import { Input } from '@/components/ui/atoms/Input';
import { Text } from '@/components/ui/atoms/Text';
import { Header } from '@/components/ui/organisms/Header';
import { AppContainer } from '@/components/ui/templates/AppContainer';
import { ScreenContainer } from '@/components/ui/templates/ScreenContainer';
import { useSafeAreaPadding } from '@/core/hooks/useSafeAreaPadding';
import { useShopStore } from '@/core/store/shop.store';
import { useTheme } from '@/core/hooks/useTheme';
import { BRAND_CONFIG } from '@/core/config/brand';
import { buildUdharReminderText, openPhoneCall, openWhatsAppMessage } from '@/utils/whatsapp';
import { useParties } from '../api/useUdharApi';
import { AddPartyModal } from '../components/AddPartyModal';
import type { PartyItem } from '../types';

type TabKey = 'customer' | 'supplier' | 'due_today';

interface UdharPartiesScreenProps {
  onOpenParty: (partyId: string) => void;
  onRecordPayment: (params: {
    partyId: string;
    partyName: string;
    direction: 'in' | 'out';
    currentDue: string;
    phone?: string | null;
  }) => void;
}

function formatRupee(raw?: string | number | null): string {
  const num = Number(raw ?? 0);
  if (!Number.isFinite(num)) return '₹0';
  const abs = Math.abs(num);
  const digits = Number.isInteger(abs) ? 0 : 2;
  return `₹${abs.toLocaleString('en-IN', { minimumFractionDigits: digits, maximumFractionDigits: 2 })}`;
}

export const UdharPartiesScreen: React.FC<UdharPartiesScreenProps> = ({
  onOpenParty,
  onRecordPayment,
}) => {
  const { t } = useTranslation();
  const { colors, isDark } = useTheme();
  const { tabScrollStyle } = useSafeAreaPadding();
  const activeShop = useShopStore((s) => s.activeShop);

  const [activeTab, setActiveTab] = useState<TabKey>('customer');
  const [search, setSearch] = useState('');
  const [isAddOpen, setIsAddOpen] = useState(false);

  const query = useParties({
    type: activeTab === 'due_today' ? 'all' : activeTab,
    due_today: activeTab === 'due_today',
    search,
  });

  const summary = query.data?.summary;
  const parties = useMemo(() => query.data?.items ?? [], [query.data?.items]);
  const dueCount = summary?.due_today_count ?? 0;

  const renderPartyCard = ({ item }: { item: PartyItem }) => {
    const rec = Number(item.total_receivable ?? 0);
    const pay = Number(item.total_payable ?? 0);
    const isSupplierView =
      activeTab === 'supplier' || (item.party_type === 'supplier' && rec === 0);
    const amount = isSupplierView ? pay : rec;
    const direction: 'in' | 'out' = isSupplierView ? 'out' : 'in';

    const todayStr = new Date().toISOString().slice(0, 10);
    const dueStr = item.next_due_date ?? null;
    const isOverdue = Boolean(dueStr && dueStr < todayStr && amount > 0);
    const isDueToday = Boolean(dueStr && dueStr === todayStr && amount > 0);

    const statusBadgeText =
      amount <= 0
        ? t('udhar.settled')
        : isOverdue
          ? `Overdue (${dueStr})`
          : isDueToday
            ? `Due Today`
            : dueStr
              ? `Due: ${dueStr}`
              : isSupplierView
                ? t('udhar.payable')
                : t('udhar.pending');

    const handleWhatsApp = () => {
      const msg = buildUdharReminderText({
        shopName: activeShop?.name ?? BRAND_CONFIG.name,
        partyName: item.name,
        amountDue: amount,
        promisedDate: dueStr,
        upiId: activeShop?.upi_id,
      });
      void openWhatsAppMessage(item.phone, msg);
    };

    return (
      <Pressable
        onPress={() => onOpenParty(item.id)}
        className="mb-3 rounded-2xl border border-border bg-card p-4 active:opacity-90">
        <View className="flex-row items-start justify-between">
          <View className="min-w-0 flex-1 pr-3">
            <Text size="p1" numberOfLines={1} className="font-bold text-foreground">
              {item.name}
            </Text>
            <Text size="c1" variant="muted" className="mt-0.5 tabular-nums">
              {item.phone || 'No phone saved'}
            </Text>
          </View>
          <Text
            size="s2"
            className={`font-bold tabular-nums ${
              amount <= 0
                ? 'text-primary'
                : isSupplierView
                  ? 'text-warning-dark dark:text-warning'
                  : 'text-error'
            }`}>
            {formatRupee(amount)}
          </Text>
        </View>

        <View className="mt-3 flex-row items-center justify-between border-t border-border/50 pt-3">
          <View
            className={`rounded-full px-3 py-1 ${
              amount <= 0
                ? 'bg-emerald-soft'
                : isOverdue
                  ? 'bg-error-soft'
                  : isDueToday
                    ? 'bg-warning-soft'
                    : 'bg-muted'
            }`}>
            <Text
              size="c1"
              className={`font-semibold ${
                amount <= 0
                  ? 'text-primary'
                  : isOverdue
                    ? 'text-error'
                    : isDueToday
                      ? 'text-warning-dark dark:text-warning'
                      : 'text-muted-foreground'
              }`}>
              {statusBadgeText}
            </Text>
          </View>

          <View className="flex-row items-center gap-2">
            <Pressable
              onPress={() => void openPhoneCall(item.phone)}
              className="h-9 w-9 items-center justify-center rounded-full border border-border bg-background active:opacity-70"
              accessibilityLabel={`Call ${item.name}`}>
              <Ionicons name="call-outline" size={16} color={colors.primary} />
            </Pressable>
            <Pressable
              onPress={handleWhatsApp}
              className="h-9 w-9 items-center justify-center rounded-full bg-emerald-soft active:opacity-70"
              accessibilityLabel={`WhatsApp reminder to ${item.name}`}>
              <Ionicons name="chatbubble-ellipses-outline" size={16} color={colors.primary} />
            </Pressable>
            <Pressable
              onPress={() =>
                onRecordPayment({
                  partyId: item.id,
                  partyName: item.name,
                  direction,
                  currentDue: String(amount),
                  phone: item.phone,
                })
              }
              className="min-h-9 items-center justify-center rounded-full bg-secondary px-4 active:opacity-80">
              <Text size="c1" className="font-bold text-white">
                {isSupplierView ? t('udhar.pay') : t('udhar.collect')}
              </Text>
            </Pressable>
          </View>
        </View>
      </Pressable>
    );
  };

  return (
    <ScreenContainer>
      <Header
        title={t('udhar.title')}
        showBackButton={false}
        rightActions={
          <Pressable
            onPress={() => setIsAddOpen(true)}
            className="min-h-9 flex-row items-center gap-1 rounded-full bg-secondary px-4 active:opacity-80">
            <Ionicons name="add" size={16} color={colors.highlight} />
            <Text size="c1" className="font-bold text-white">
              {t('udhar.addParty')}
            </Text>
          </Pressable>
        }
      />
      <AppContainer className="flex-1 pt-4">

        {/* 2-Column Hero KPIs */}
        <View className="mb-4 flex-row gap-3">
          <Pressable
            onPress={() => setActiveTab('customer')}
            className={`flex-1 rounded-2xl border p-3.5 ${
              isDark
                ? 'border-primary/30 bg-emerald-soft/20'
                : 'border-primary/25 bg-emerald-soft'
            }`}>
            <Text size="c1" className="font-semibold text-primary">
              {t('udhar.toReceive')}
            </Text>
            <Text
              size="s1"
              numberOfLines={1}
              className="mt-1 font-bold text-foreground tabular-nums">
              {formatRupee(summary?.total_receivable)}
            </Text>
            <Text size="c1" variant="muted" className="mt-0.5">
              {t('udhar.dueTodaySub', { count: dueCount })}
            </Text>
          </Pressable>

          <Pressable
            onPress={() => setActiveTab('supplier')}
            className={`flex-1 rounded-2xl border p-3.5 ${
              isDark
                ? 'border-warning/30 bg-warning-soft/20'
                : 'border-warning/40 bg-warning-soft'
            }`}>
            <Text
              size="c1"
              className="font-semibold text-warning-dark dark:text-warning">
              {t('udhar.toPay')}
            </Text>
            <Text
              size="s1"
              numberOfLines={1}
              className="mt-1 font-bold text-foreground tabular-nums">
              {formatRupee(summary?.total_payable)}
            </Text>
            <Text size="c1" variant="muted" className="mt-0.5">
              {t('udhar.supplierBills')}
            </Text>
          </Pressable>
        </View>

        {/* Filter Chips */}
        <View className="mb-3 shrink-0">
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: 8, alignItems: 'center', paddingVertical: 2 }}>
            {[
              { key: 'customer' as TabKey, label: t('udhar.customers') },
              { key: 'supplier' as TabKey, label: t('udhar.suppliers') },
              { key: 'due_today' as TabKey, label: t('udhar.dueToday', { count: dueCount }) },
            ].map((tab) => {
              const active = activeTab === tab.key;
              return (
                <Pressable
                  key={tab.key}
                  onPress={() => setActiveTab(tab.key)}
                  className={`min-h-10 items-center justify-center rounded-full border px-4 ${
                    active ? 'border-secondary bg-secondary' : 'border-border bg-card'
                  }`}>
                  <Text
                    size="c1"
                    className={`font-bold ${active ? 'text-white' : 'text-foreground'}`}>
                    {tab.label}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>

        {/* Search using global <Input /> */}
        <View className="mb-3">
          <Input
            value={search}
            onChangeText={setSearch}
            placeholder={t('udhar.searchPlaceholder')}
            leftIcon="search-outline"
            rightIcon={search.length > 0 ? 'close-circle' : undefined}
            onRightIconPress={search.length > 0 ? () => setSearch('') : undefined}
            className="min-h-12"
          />
        </View>

        {/* List */}
        {query.isLoading ? (
          <View className="flex-1 items-center justify-center">
            <ActivityIndicator color={colors.primary} size="large" />
          </View>
        ) : (
          <FlatList
            data={parties}
            keyExtractor={(item) => item.id}
            renderItem={renderPartyCard}
            contentContainerStyle={tabScrollStyle}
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
                icon="people-outline"
                title={t('udhar.emptyTitle')}
                description={t('udhar.emptyDesc')}
                actionLabel={t('udhar.emptyAction')}
                onAction={() => setIsAddOpen(true)}
                className="mt-4"
              />
            }
          />
        )}
      </AppContainer>

      <AddPartyModal
        visible={isAddOpen}
        defaultType={activeTab === 'supplier' ? 'supplier' : 'customer'}
        onClose={() => setIsAddOpen(false)}
      />
    </ScreenContainer>
  );
};
