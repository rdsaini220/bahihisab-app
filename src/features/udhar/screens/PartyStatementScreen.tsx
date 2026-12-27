import React, { useMemo, useState } from 'react';
import {
  FlatList,
  Pressable,
  RefreshControl,
  View,
} from 'react-native';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { EmptyState } from '@/components/feedback/EmptyState';
import { LoadingState } from '@/components/feedback/LoadingState';
import { Text } from '@/components/ui/atoms/Text';
import { toast } from '@/components/primitives/toast';
import { Header } from '@/components/ui/organisms/Header';
import { AppContainer } from '@/components/ui/templates/AppContainer';
import { ScreenContainer } from '@/components/ui/templates/ScreenContainer';
import { ScreenFooter } from '@/components/ui/templates/ScreenFooter';
import { BRAND_CONFIG } from '@/core/config/brand';
import { useSafeAreaPadding } from '@/core/hooks/useSafeAreaPadding';
import { useShopStore } from '@/core/store/shop.store';
import { useTheme } from '@/core/hooks/useTheme';
import { buildUdharReminderText, openPhoneCall, openWhatsAppMessage } from '@/utils/whatsapp';
import { usePartyDetail } from '../api/useUdharApi';
import type { PartyLedgerEntry } from '../types';

interface PartyStatementScreenProps {
  partyId: string;
  onBack: () => void;
  onRecordPayment: (params: {
    partyId: string;
    partyName: string;
    direction: 'in' | 'out';
    currentDue: string;
    phone?: string | null;
  }) => void;
}

function fmtMoney(val?: string | number | null): string {
  const n = Number(val ?? 0);
  if (!Number.isFinite(n)) return '₹0';
  const abs = Math.abs(n);
  const digits = Number.isInteger(abs) ? 0 : 2;
  return `₹${abs.toLocaleString('en-IN', { minimumFractionDigits: digits, maximumFractionDigits: 2 })}`;
}

function fmtShortDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso.slice(0, 10);
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
}

export const PartyStatementScreen: React.FC<PartyStatementScreenProps> = ({
  partyId,
  onBack,
  onRecordPayment,
}) => {
  const { colors } = useTheme();
  const { t } = useTranslation();
  const { normalScrollStyle } = useSafeAreaPadding();
  const activeShop = useShopStore((s) => s.activeShop);
  const [rangeFilter, setRangeFilter] = useState<'month' | 'all'>('month');

  const query = usePartyDetail(partyId);
  const party = query.data?.party;
  const allEntries = useMemo(() => query.data?.timeline ?? [], [query.data?.timeline]);

  const entries = useMemo(() => {
    const sorted = [...allEntries].reverse();
    if (rangeFilter === 'all') return sorted;
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
    return sorted.filter((e) => new Date(e.date).getTime() >= monthStart);
  }, [allEntries, rangeFilter]);

  const rec = Number(party?.total_receivable ?? 0);
  const pay = Number(party?.total_payable ?? 0);
  const isSupplier = party?.party_type === 'supplier' || (pay > rec && rec === 0);
  const balance = isSupplier ? pay : rec;
  const direction: 'in' | 'out' = isSupplier ? 'out' : 'in';

  const handleReminder = () => {
    if (!party) return;
    const msg = buildUdharReminderText({
      shopName: activeShop?.name ?? BRAND_CONFIG.name,
      partyName: party.name,
      amountDue: balance,
      promisedDate: party.next_due_date,
      upiId: activeShop?.upi_id,
    });
    void openWhatsAppMessage(party.phone, msg);
  };

  const handleSharePdf = async () => {
    if (!party) return;
    try {
      const rowsHtml = allEntries
        .map(
          (e) =>
            `<tr>
              <td>${fmtShortDate(e.date)}</td>
              <td>${e.reference}</td>
              <td style="text-align:right">${Number(e.debit) > 0 ? fmtMoney(e.debit) : '-'}</td>
              <td style="text-align:right">${Number(e.credit) > 0 ? fmtMoney(e.credit) : '-'}</td>
              <td style="text-align:right">${fmtMoney(e.running_balance)}</td>
            </tr>`
        )
        .join('');
      const html = `
        <html><body style="font-family:sans-serif;padding:24px;color:#111">
          <h2 style="margin:0;color:#07382D">${activeShop?.name ?? BRAND_CONFIG.name}</h2>
          <p style="margin:4px 0 16px;color:#555">Statement for <b>${party.name}</b> ${party.phone ? `(${party.phone})` : ''}</p>
          <div style="background:#E6F7EF;padding:12px;border-radius:8px;margin-bottom:16px">
            <b>${isSupplier ? 'Net Payable (Dena Hai)' : 'Net Receivable (Lena Hai)'}:</b> ${fmtMoney(balance)}
          </div>
          <table width="100%" border="1" cellspacing="0" cellpadding="6" style="border-collapse:collapse;font-size:12px">
            <tr style="background:#07382D;color:#fff"><th>Date</th><th>Ref</th><th>Debit</th><th>Credit</th><th>Balance</th></tr>
            ${rowsHtml || '<tr><td colspan="5" style="text-align:center">No entries yet</td></tr>'}
          </table>
        </body></html>`;
      const { uri } = await Print.printToFileAsync({ html });
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri, { mimeType: 'application/pdf', dialogTitle: `${party.name} Statement` });
      } else {
        toast.info('PDF sharing is not available on this device.');
      }
    } catch {
      toast.error('Could not generate statement PDF.');
    }
  };

  const renderEntry = ({ item }: { item: PartyLedgerEntry }) => {
    const isPositiveCharge = Number(item.debit) > 0;
    const amt = isPositiveCharge ? item.debit : item.credit;
    const iconName: keyof typeof Ionicons.glyphMap =
      item.entry_type === 'payment_in' || item.entry_type === 'payment_out'
        ? 'cash-outline'
        : item.entry_type === 'sales_return' || item.entry_type === 'purchase_return'
          ? 'return-down-back-outline'
          : 'receipt-outline';

    return (
      <View className="mb-2.5 flex-row items-center gap-3 rounded-2xl border border-border bg-card p-3.5">
        <View
          className={`h-10 w-10 items-center justify-center rounded-xl ${
            isPositiveCharge ? 'bg-error-soft' : 'bg-emerald-soft'
          }`}>
          <Ionicons
            name={iconName}
            size={18}
            color={isPositiveCharge ? colors.error : colors.primary}
          />
        </View>
        <View className="min-w-0 flex-1">
          <Text size="p2" numberOfLines={1} className="font-bold text-foreground">
            {item.reference}
          </Text>
          <Text size="c1" variant="muted" className="mt-0.5 capitalize">
            {fmtShortDate(item.date)}
            {item.payment_mode ? ` • ${item.payment_mode.toUpperCase()}` : ''}
            {item.note ? ` • ${item.note}` : ''}
          </Text>
        </View>
        <View className="items-end">
          <Text
            size="p2"
            className={`font-bold tabular-nums ${isPositiveCharge ? 'text-error' : 'text-primary'}`}>
            {isPositiveCharge ? `+ ${fmtMoney(amt)}` : `- ${fmtMoney(amt)}`}
          </Text>
          <Text size="c1" variant="muted" className="mt-0.5 tabular-nums">
            Bal: {fmtMoney(item.running_balance)}
          </Text>
        </View>
      </View>
    );
  };

  if (query.isLoading) {
    return (
      <ScreenContainer>
        <LoadingState title={t('loading.statement')} />
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer>
      <Header
        title={party?.name ?? 'Party Statement'}
        subtitle={`${party?.phone || 'No phone'} • ${party?.party_type ?? 'customer'}`}
        onBackPress={onBack}
        rightActions={
          <View className="flex-row items-center gap-2">
            <Pressable
              onPress={() => void openPhoneCall(party?.phone)}
              className="h-9 w-9 items-center justify-center rounded-full border border-border bg-muted active:opacity-70">
              <Ionicons name="call-outline" size={18} color={colors.primary} />
            </Pressable>
            <Pressable
              onPress={() => void handleSharePdf()}
              className="h-9 w-9 items-center justify-center rounded-full border border-border bg-muted active:opacity-70">
              <Ionicons name="document-text-outline" size={18} color={colors.primary} />
            </Pressable>
          </View>
        }
      />
      <AppContainer className="flex-1 pt-4">

        {/* Dark Emerald Hero Card */}
        <View className="mb-4 rounded-2xl bg-secondary p-4">
          <View className="flex-row items-center justify-between">
            <Text size="c1" className="font-semibold text-white/80">
              {isSupplier ? 'Net Balance (Dena Hai)' : 'Net Balance (Lena Hai)'}
            </Text>
            {party?.next_due_date && (
              <View className="rounded-full bg-highlight px-3 py-1">
                <Text size="c1" className="font-bold text-highlight-foreground">
                  Promised: {fmtShortDate(party.next_due_date)}
                </Text>
              </View>
            )}
          </View>
          <View className="mt-2 flex-row items-baseline justify-between">
            <Text size="h1" className="font-bold text-white tabular-nums">
              {fmtMoney(balance)}
            </Text>
            <Text size="c1" className="text-white/75">
              {allEntries.length} transactions
            </Text>
          </View>
        </View>

        {/* Range Switch */}
        <View className="mb-3 flex-row items-center justify-between">
          <View className="flex-row gap-2">
            {(['month', 'all'] as const).map((k) => {
              const active = rangeFilter === k;
              return (
                <Pressable
                  key={k}
                  onPress={() => setRangeFilter(k)}
                  className={`rounded-full border px-4 py-1.5 ${
                    active ? 'border-secondary bg-secondary' : 'border-border bg-card'
                  }`}>
                  <Text
                    size="c1"
                    className={`font-bold ${active ? 'text-white' : 'text-foreground'}`}>
                    {k === 'month' ? 'This Month' : 'All Time'}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          <Text size="c1" variant="muted" className="font-semibold uppercase tracking-wide">
            Statement Entries
          </Text>
        </View>

        <FlatList
          data={entries}
          keyExtractor={(item) => `${item.entry_type}-${item.entry_id}`}
          renderItem={renderEntry}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={normalScrollStyle}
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
              title="No ledger entries yet"
              description="Bills and payments for this period appear here."
              compact
              className="mt-4"
            />
          }
        />
      </AppContainer>

      {/* Safe-Area Sticky Bottom Dual Action Bar */}
      <ScreenFooter variant="card">
        <View className="flex-row gap-3">
          <Pressable
            onPress={handleReminder}
            className="min-h-12 flex-1 flex-row items-center justify-center gap-2 rounded-xl border border-primary/30 bg-emerald-soft active:opacity-80">
            <Ionicons name="chatbubble-ellipses-outline" size={18} color={colors.primary} />
            <Text size="p2" className="font-bold text-primary">
              Send Reminder
            </Text>
          </Pressable>
          <Pressable
            onPress={() => {
              if (!party) return;
              onRecordPayment({
                partyId: party.id,
                partyName: party.name,
                direction,
                currentDue: String(balance),
                phone: party.phone,
              });
            }}
            className="min-h-12 flex-1 flex-row items-center justify-center gap-2 rounded-xl bg-secondary active:opacity-85">
            <Ionicons name="wallet-outline" size={18} color={colors.highlight} />
            <Text size="p2" className="font-bold text-white">
              Record Payment
            </Text>
          </Pressable>
        </View>
      </ScreenFooter>
    </ScreenContainer>
  );
};
