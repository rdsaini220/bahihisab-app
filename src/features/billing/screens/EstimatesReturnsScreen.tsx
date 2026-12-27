import React, { useState } from 'react';
import { FlatList, Pressable, RefreshControl, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { EmptyState } from '@/components/feedback/EmptyState';
import { LoadingState } from '@/components/feedback/LoadingState';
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
  const { t } = useTranslation();
  const { normalScrollStyle } = useSafeAreaPadding();
  const activeShop = useShopStore((s) => s.activeShop);
  const [tab, setTab] = useState<'estimate' | 'sales_return'>('estimate');

  const query = useInvoices({ doc_type: tab, limit: 50 });
  const convertMutation = useConvertEstimateToBill();
  const items = query.data?.items ?? [];

  const handleShareEstimate = (inv: Invoice) => {
    const msg = [
      `*${activeShop?.name ?? BRAND_CONFIG.name}* — ${t('billing.shareQuoteHeader')}`,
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
                  ? t('billing.validTill', { date: item.valid_until })
                  : t('billing.quoteOnlyBadge')
                : t('billing.stockAddedBack')}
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
                  {t('billing.convertToBill')}
                </Text>
              </Pressable>
            </View>
          ) : (
            <Pressable
              onPress={() => onOpenInvoice(item.id)}
              className="rounded-full border border-border px-3.5 py-1.5 active:opacity-75">
              <Text size="c1" className="font-bold text-foreground">
                {t('billing.viewReceipt')}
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
        title={t('billing.estimatesReturnsTitle')}
        onBackPress={onBack}
        rightActions={
          <Pressable
            onPress={onCreateNewEstimate}
            className="min-h-9 flex-row items-center gap-1 rounded-full bg-secondary px-3.5 active:opacity-80">
            <Ionicons name="add" size={16} color={colors.highlight} />
            <Text size="c1" className="font-bold text-white">
              {t('billing.newQuoteBtn')}
            </Text>
          </Pressable>
        }
      />
      <AppContainer className="flex-1 pt-4">

        <View className="mb-4 flex-row rounded-full border border-border bg-muted p-1">
          {(
            [
              { key: 'estimate', label: t('billing.tabQuotes') },
              { key: 'sales_return', label: t('billing.tabReturns') },
            ] as const
          ).map((tabOption) => {
            const active = tab === tabOption.key;
            return (
              <Pressable
                key={tabOption.key}
                onPress={() => setTab(tabOption.key)}
                className={`min-h-10 flex-1 items-center justify-center rounded-full ${
                  active ? 'bg-secondary' : 'bg-transparent'
                }`}>
                <Text
                  size="c1"
                  className={`font-bold ${active ? 'text-white' : 'text-muted-foreground'}`}>
                  {tabOption.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {query.isLoading ? (
          <LoadingState title="Loading..." />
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
              <EmptyState
                icon="document-text-outline"
                title={tab === 'estimate' ? t('billing.emptyQuotesTitle') : t('billing.emptyReturnsTitle')}
                description={
                  tab === 'estimate'
                    ? t('billing.emptyQuotesDesc')
                    : t('billing.emptyReturnsDesc')
                }
                className="mt-4"
              />
            }
          />
        )}
      </AppContainer>
    </ScreenContainer>
  );
};
