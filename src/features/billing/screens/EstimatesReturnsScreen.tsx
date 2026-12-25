import React, { useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, RefreshControl, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Text } from '@/components/ui/atoms/Text';
import { Header } from '@/components/ui/organisms/Header';
import { AppContainer } from '@/components/ui/templates/AppContainer';
import { ScreenContainer } from '@/components/ui/templates/ScreenContainer';
import { BRAND_CONFIG } from '@/core/config/brand';
import { useSafeAreaPadding } from '@/core/hooks/useSafeAreaPadding';
import { useShopStore } from '@/core/store/shop.store';
import { useTheme } from '@/core/hooks/useTheme';
import { openWhatsAppMessage } from '@/utils/whatsapp';
import { useConvertEstimateToBill, useInvoices } from '../api/useBillingApi';
import type { Invoice } from '@/types/pos';

interface EstimatesReturnsScreenProps {
  onBack: () => void;
  onOpenInvoice: (invoiceId: string) => void;
  onCreateNewEstimate: () => void;
}

function fmtMoney(val?: string | number | null): string {
  const n = Number(val ?? 0);
  if (!Number.isFinite(n)) return '₹0';
  return `₹${Math.abs(n).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
}

export const EstimatesReturnsScreen: React.FC<EstimatesReturnsScreenProps> = ({
  onBack,
  onOpenInvoice,
  onCreateNewEstimate,
}) => {
  const { colors } = useTheme();
  const { normalScrollStyle } = useSafeAreaPadding();
  const activeShop = useShopStore((s) => s.activeShop);
  const [tab, setTab] = useState<'estimate' | 'sales_return'>('estimate');

  const query = useInvoices({ doc_type: tab, limit: 50 });
  const convertMutation = useConvertEstimateToBill();
  const items = query.data?.items ?? [];

  const handleShareEstimate = (inv: Invoice) => {
    const msg = [
      `*${activeShop?.name ?? BRAND_CONFIG.name}* — Estimate / Quote`,
      `Ref: ${inv.invoice_number}`,
      inv.customer_name ? `Customer: ${inv.customer_name}` : '',
      `Total: *${fmtMoney(inv.total_amount)}*`,
      inv.valid_until ? `Valid until: ${inv.valid_until}` : '',
      'Sent via BahiHisab',
    ]
      .filter(Boolean)
      .join('\n');
    void openWhatsAppMessage(inv.customer_phone, msg);
  };

  const handleConvert = async (inv: Invoice) => {
    try {
      const bill = await convertMutation.mutateAsync({ invoiceId: inv.id, payment_mode: 'upi' });
      onOpenInvoice(bill.id);
    } catch {
      // handled by mutation toast
    }
  };

  const renderItem = ({ item }: { item: Invoice }) => {
    const isEstimate = tab === 'estimate';
    return (
      <View className="mb-3 rounded-2xl border border-border bg-card p-4">
        <View className="flex-row items-start justify-between">
          <View className="min-w-0 flex-1 pr-3">
            <Text size="p1" className="font-bold text-foreground">
              {item.invoice_number}
            </Text>
            <Text size="c1" variant="muted" className="mt-0.5">
              {item.customer_name || 'Walk-in Customer'}
              {item.created_at ? ` • ${item.created_at.slice(0, 10)}` : ''}
            </Text>
          </View>
          <Text
            size="s2"
            className={`font-bold tabular-nums ${isEstimate ? 'text-foreground' : 'text-primary'}`}>
            {fmtMoney(item.total_amount)}
          </Text>
        </View>

        <View className="mt-3 flex-row items-center justify-between border-t border-border/50 pt-3">
          <View
            className={`rounded-full px-3 py-1 ${
              isEstimate ? 'bg-warning-soft' : 'bg-emerald-soft'
            }`}>
            <Text
              size="c1"
              className={`font-bold ${
                isEstimate ? 'text-warning-dark dark:text-warning' : 'text-primary'
              }`}>
              {isEstimate
                ? item.valid_until
                  ? `Valid till ${item.valid_until}`
                  : 'Quote Only'
                : 'Stock Added Back'}
            </Text>
          </View>

          {isEstimate ? (
            <View className="flex-row items-center gap-2">
              <Pressable
                onPress={() => handleShareEstimate(item)}
                className="h-9 w-9 items-center justify-center rounded-full bg-emerald-soft active:opacity-70">
                <Ionicons name="chatbubble-ellipses-outline" size={16} color={colors.primary} />
              </Pressable>
              <Pressable
                onPress={() => void handleConvert(item)}
                disabled={convertMutation.isPending}
                className="min-h-9 flex-row items-center gap-1 rounded-full bg-secondary px-3.5 active:opacity-80">
                <Ionicons name="flash-outline" size={14} color={colors.highlight} />
                <Text size="c1" className="font-bold text-white">
                  Convert to Bill
                </Text>
              </Pressable>
            </View>
          ) : (
            <Pressable
              onPress={() => onOpenInvoice(item.id)}
              className="rounded-full border border-border px-3.5 py-1.5 active:opacity-75">
              <Text size="c1" className="font-bold text-foreground">
                View Receipt
              </Text>
            </Pressable>
          )}
        </View>
      </View>
    );
  };

  return (
    <ScreenContainer>
      <Header
        title="Estimates & Returns"
        onBackPress={onBack}
        rightActions={
          <Pressable
            onPress={onCreateNewEstimate}
            className="min-h-9 flex-row items-center gap-1 rounded-full bg-secondary px-3.5 active:opacity-80">
            <Ionicons name="add" size={16} color={colors.highlight} />
            <Text size="c1" className="font-bold text-white">
              Quote
            </Text>
          </Pressable>
        }
      />
      <AppContainer className="flex-1 pt-3">

        <View className="mb-4 flex-row rounded-full border border-border bg-muted p-1">
          {(
            [
              { key: 'estimate', label: 'Estimates' },
              { key: 'sales_return', label: 'Sales Returns' },
            ] as const
          ).map((t) => {
            const active = tab === t.key;
            return (
              <Pressable
                key={t.key}
                onPress={() => setTab(t.key)}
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
                <Ionicons name="document-text-outline" size={36} color={colors.mutedForeground} />
                <Text size="p1" className="mt-2 font-bold text-foreground">
                  No {tab === 'estimate' ? 'estimates' : 'sales returns'} yet
                </Text>
                <Text size="c1" variant="muted" className="mt-1 text-center">
                  {tab === 'estimate'
                    ? 'Save quotes without deducting stock — convert to Cash Memo in 1 tap.'
                    : 'Sales returns automatically add stock back & adjust customer Udhar.'}
                </Text>
              </View>
            }
          />
        )}
      </AppContainer>
    </ScreenContainer>
  );
};
